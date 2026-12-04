/*
 * Simulated KKL adapter + Fenix-5.2-like ECU, for trying the UI without a car
 * and for the node tests. Behaviour follows docs/kwp71-protocol.md; the real
 * ECU's address/baud/DTC encoding are unknown, so they are parameters here.
 */
(function (root) {
  'use strict';

  const sleep = (ms) => new Promise((r) => setTimeout(r, Math.max(0, ms)));
  const now = () => performance.now();

  class SimTransport {
    constructor(cfg) {
      this.cfg = Object.assign({
        address: 0x10,
        baud: 12700,
        echo: true,
        idBlocks: [
          { title: 0xF6, data: Array.from('3135931801', (c) => c.charCodeAt(0)) },
          { title: 0xF6, data: [0x00, 0x00] },
          { title: 0xF6, data: Array.from('0261203553', (c) => c.charCodeAt(0)) },
        ],
        // 5-byte records; first byte is the (unknown-encoding) fault number
        dtcRecords: [[0x7B, 0x01, 0x00, 0x05, 0x00], [0xE8, 0x00, 0x00, 0x01, 0x00]],
        flashCodes: ['1-2-3', '2-3-2'],
        flashOnMs: 400, flashOffMs: 600, digitPauseMs: 3000,
        log: null,
      }, cfg || {});
      this.name = 'Simulator';
      this.baud = 0;
      this.isOpen = false;
      this.queue = [];
      this.waiter = null;
      this.lineListeners = [];
      this.low = false;          // tester holds line low (break)
      this.ecuLow = false;       // ECU holds line low (flashing)
      this.seq = null;           // current 5-baud / press sequence
      this.inbox = [];           // bytes tester -> ECU
      this.inboxWaiter = null;
      this.session = false;
      this.flashIdx = 0;
      this.flashing = false;
    }

    _log(m) { if (this.cfg.log) this.cfg.log('sim', m); }

    // ---- transport interface ------------------------------------------------
    async open(baud) { this.baud = baud; this.isOpen = true; this.queue = []; }
    async reopen(baud) { await this.open(baud); }
    async close() { this.isOpen = false; this.session = false; }
    onLineEvent(cb) {
      this.lineListeners.push(cb);
      return () => { this.lineListeners = this.lineListeners.filter((x) => x !== cb); };
    }
    _emitLine(kind) { const t = now(); for (const cb of this.lineListeners) cb({ t, kind }); }
    _push(b) {
      if (this.waiter) { const w = this.waiter; this.waiter = null; clearTimeout(w.timer); w.resolve(b); }
      else this.queue.push({ b, t: now() });
    }
    readByte(timeoutMs) {
      if (this.queue.length) return Promise.resolve(this.queue.shift().b);
      return new Promise((resolve) => {
        const w = { resolve, timer: null };
        w.timer = setTimeout(() => { if (this.waiter === w) this.waiter = null; resolve(null); }, timeoutMs);
        this.waiter = w;
      });
    }
    unread(b) { this.queue.unshift({ b, t: now() }); }
    flushInput() { this.queue = []; }

    async write(bytes) {
      for (const b of bytes) {
        if (this.cfg.echo) {
          // echo reflects the real line level: ECU pulling low wins
          this._push(this.ecuLow ? 0x00 : b);
        }
        if (this.session) this._ecuRx(b);
        else if (this.awaitKb2) this.awaitKb2(b);
      }
    }

    async setBreak(on) {
      on = !!on;
      if (on === this.low) return;
      const t = now();
      this.low = on;
      if (on) {
        this._emitLine('BreakError'); // our own break echoes back
        if (!this.seq) this._startSeq(t);
        this.seq.edges.push({ t, low: true });
      } else if (this.seq) {
        this.seq.edges.push({ t, low: false });
        if (this.seq.press) this._endPress(t);
      }
    }

    // ---- line decoding ------------------------------------------------------
    _levelAt(edges, t) {
      let lvl = false;
      for (const e of edges) { if (e.t <= t) lvl = e.low; else break; }
      return lvl;
    }

    _startSeq(t0) {
      const seq = { t0, edges: [], press: false };
      this.seq = seq;
      setTimeout(() => {
        if (this.seq !== seq) return;
        const firstRelease = seq.edges.find((e) => !e.low);
        const lowFor = (firstRelease ? firstRelease.t : now()) - t0;
        const lowPulses = seq.edges.filter((e) => e.low).length;
        if (lowFor >= 1000 && lowPulses === 1) { // one long continuous low = button press
          seq.press = true;
          if (firstRelease) this._endPress(firstRelease.t);
          return;
        }
        this.seq = null;
        const bits = [];
        for (let i = 1; i <= 8; i++) bits.push(this._levelAt(seq.edges, t0 + (i + 0.5) * 200) ? 0 : 1);
        let addr = 0;
        for (let i = 0; i < 7; i++) addr |= bits[i] << i;
        const ones = bits.slice(0, 7).reduce((a, b) => a + b, 0);
        const parityOk = (ones + bits[7]) % 2 === 1;
        this._log(`5-baud byte decoded: ${addr.toString(16)} parity ${parityOk ? 'ok' : 'BAD'}`);
        if (parityOk) this._onAddress(addr);
      }, 1850);
    }

    _endPress(tRelease) {
      const seq = this.seq;
      this.seq = null;
      const dur = tRelease - seq.t0;
      this._log(`button press ${Math.round(dur)} ms`);
      if (dur < 1000 || dur > 3000 || this.session) return;
      // presses less than 3 s apart select a test mode (1, 2 or 3 presses)
      this.presses = (this.presses || 0) + 1;
      clearTimeout(this.modeTimer);
      this.modeTimer = setTimeout(() => {
        const n = this.presses;
        this.presses = 0;
        if (n === 1) this._flashNext();
        else if (n === 3) this._actuatorTest();
        else this._log(`test mode ${n} selected (not simulated)`);
      }, 3000);
    }

    async _actuatorTest() {
      this.mode3 = [];
      for (const c of ['radiator fan', 'injectors', 'idle air control valve', 'EVAP purge valve']) {
        this._log(`mode 3: activating ${c}`);
        this.mode3.push(c);
        await sleep(this.cfg.actuatorStepMs || 2000);
      }
      this._log('mode 3: sequence done (real ECU: until ignition off)');
    }

    // ---- blink codes --------------------------------------------------------
    async _flashNext() {
      if (this.flashing) return;
      this.flashing = true;
      const codes = this.cfg.flashCodes.length ? this.cfg.flashCodes : ['1-1-1'];
      const code = codes[this.flashIdx % codes.length];
      this.flashIdx++;
      this._log(`flashing ${code}`);
      await sleep(800);
      const digits = code.split('-').map(Number);
      for (let d = 0; d < digits.length; d++) {
        for (let n = 0; n < digits[d]; n++) {
          this.ecuLow = true;
          this._emitLine('BreakError');
          await sleep(this.cfg.flashOnMs);
          this.ecuLow = false;
          await sleep(this.cfg.flashOffMs);
        }
        if (d < digits.length - 1) await sleep(this.cfg.digitPauseMs - this.cfg.flashOffMs);
      }
      this.flashing = false;
    }

    // ---- KWP71 ECU ----------------------------------------------------------
    async _onAddress(addr) {
      if (addr !== this.cfg.address) { this._log(`address ${addr.toString(16)} not mine`); return; }
      await sleep(100);
      if (this.baud !== this.cfg.baud) {
        this._log(`tester is at ${this.baud} baud, ECU talks ${this.cfg.baud}: sending garbage`);
        this._push(0xE6); await sleep(3); this._push(0x00);
        return;
      }
      for (const b of [0x55, 0xAB, 0x02]) { this._push(b); await sleep(4); }
      const kb2c = await new Promise((resolve) => {
        const timer = setTimeout(() => { this.awaitKb2 = null; resolve(null); }, 300);
        this.awaitKb2 = (b) => { clearTimeout(timer); this.awaitKb2 = null; resolve(b); };
      });
      if (kb2c !== 0xFD) { this._log(`bad/missing KB2 complement: ${kb2c}`); return; }
      this._log('session started');
      this.session = true;
      this.counter = 0;
      this._ecuSession().catch((e) => { this._log(`session ended: ${e.message}`); this.session = false; });
    }

    _ecuRx(b) {
      if (this.inboxWaiter) { const w = this.inboxWaiter; this.inboxWaiter = null; clearTimeout(w.timer); w.resolve(b); }
      else this.inbox.push(b);
    }
    _ecuRead(timeout) {
      if (this.inbox.length) return Promise.resolve(this.inbox.shift());
      return new Promise((resolve, reject) => {
        const w = { resolve, timer: null };
        w.timer = setTimeout(() => { if (this.inboxWaiter === w) this.inboxWaiter = null; reject(new Error('ECU timeout')); }, timeout);
        this.inboxWaiter = w;
      });
    }

    async _ecuSendBlock(title, data) {
      await sleep(5);
      this.counter = (this.counter + 1) & 0xFF;
      const blk = [data.length + 3, this.counter, title, ...data, 0x03];
      for (let i = 0; i < blk.length; i++) {
        await sleep(1);
        this._push(blk[i]);
        if (i === blk.length - 1) break;
        const c = await this._ecuRead(200);
        if (c !== (~blk[i] & 0xFF)) throw new Error(`bad complement ${c} for ${blk[i]}`);
      }
    }

    async _ecuRecvBlock(timeout) {
      const len = await this._ecuRead(timeout);
      const blk = [len];
      await sleep(1); this._push(~len & 0xFF);
      for (let i = 1; i <= len; i++) {
        const b = await this._ecuRead(200);
        blk.push(b);
        if (i === len) break;
        await sleep(1); this._push(~b & 0xFF);
      }
      this.counter = blk[1];
      return { title: blk[2], data: blk.slice(3, -1) };
    }

    async _ecuSendTelegram(blocks) {
      for (const b of blocks) {
        await this._ecuSendBlock(b.title, b.data);
        const r = await this._ecuRecvBlock(1100);
        if (r.title !== 0x09) throw new Error('tester did not ACK');
      }
      await this._ecuSendBlock(0x09, []);
    }

    async _ecuSession() {
      await this._ecuSendTelegram(this.cfg.idBlocks);
      for (;;) {
        const req = await this._ecuRecvBlock(1100); // tester silence > 1.1 s ends session
        if (!this.session) return;
        if (req.title === 0x09) { await this._ecuSendBlock(0x09, []); continue; }
        if (req.title === 0x07) {
          const recs = this.cfg.dtcRecords;
          const blocks = [];
          if (!recs.length) blocks.push({ title: 0xFC, data: [0x00] });
          for (let i = 0; i < recs.length; i += 2) blocks.push({ title: 0xFC, data: [].concat(...recs.slice(i, i + 2)) });
          await this._ecuSendTelegram(blocks);
          continue;
        }
        if (req.title === 0x08) { await this._ecuSendTelegram([{ title: 0xFB, data: [0x01, req.data[0] || 0] }]); continue; }
        this._log(`unsupported title ${req.title.toString(16)} -> NAK`);
        await this._ecuSendBlock(0x0A, []);
      }
    }
  }

  const api = { SimTransport };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.V850Sim = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
