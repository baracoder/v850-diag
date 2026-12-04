/*
 * Simulated KKL adapter + car: the Fenix 5.2 engine ECU's blink codes and
 * mode 3 test (on its own pin in reality), and a few D2 units (pin 7).
 * The simulator ignores pins: everything shares one virtual line.
 */
(function (root) {
  'use strict';

  const sleep = (ms) => new Promise((r) => setTimeout(r, Math.max(0, ms)));
  const now = () => performance.now();

  class SimTransport {
    constructor(cfg) {
      this.cfg = Object.assign({
        echo: true,
        // D2 units on the K-line (pin 7): address -> {id, dtcs (raw bytes)}
        d2Units: {
          0x01: { id: '9140773', dtcs: [] },
          0x51: { id: '9148437', dtcs: [0x02, 0x05] },
          0x58: { id: '9162943', dtcs: [0x0D] },
          0x6E: { id: '9442530', dtcs: [], busy: true },
        },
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

    // ---- D2 (KWP D3 B0) units -------------------------------------------------
    async _onAddress(addr) {
      const unit = this.cfg.d2Units[addr];
      if (!unit) { this._log(`address ${addr.toString(16)}: nobody home`); return; }
      await sleep(60);
      if (this.baud !== 10400) {
        this._log(`tester at ${this.baud} baud, D2 talks 10400: garbage`);
        this._push(0xE6); await sleep(3); this._push(0x00);
        return;
      }
      for (const b of [0x55, 0xD3, 0xB0]) { this._push(b); await sleep(5); }
      const c = await new Promise((resolve) => {
        const timer = setTimeout(() => { this.awaitKb2 = null; resolve(null); }, 300);
        this.awaitKb2 = (b) => { clearTimeout(timer); this.awaitKb2 = null; resolve(b); };
      });
      if (c !== 0x4F) { this._log(`bad/missing ~B0: ${c}`); return; }
      await sleep(30);
      this._push(~addr & 0xFF);
      this._log(`D2 session with ${addr.toString(16)}`);
      this.session = { addr, unit, buf: [] };
      this._armTimeout();
    }

    _armTimeout() {
      clearTimeout(this.sessTimer);
      this.sessTimer = setTimeout(() => { this._log('D2 session timed out'); this.session = false; }, 5000);
    }

    _ecuRx(b) {
      const s = this.session;
      s.buf.push(b);
      const n = s.buf[0] & 0x3F;
      if (s.buf.length < n + 3) return;
      const f = s.buf; s.buf = [];
      const cs = f.slice(0, -1).reduce((a, x) => a + x, 0) & 0xFF;
      if (cs !== f[f.length - 1] || f[1] !== s.addr) { this._log('bad frame ignored'); return; }
      this._armTimeout();
      this._d2Handle(f.slice(3, -1)).catch((e) => this._log(e.message));
    }

    async _d2Send(data) {
      await sleep(25);
      const f = [0x80 + data.length + 1, 0x13, this.session.addr, ...data];
      f.push(f.reduce((a, x) => a + x, 0) & 0xFF);
      for (const b of f) { this._push(b); await sleep(1); }
    }

    async _d2Handle(req) {
      const u = this.session.unit;
      const sid = req[0];
      if (sid === 0xA1) return this._d2Send([0xE1]);
      if (sid === 0xA0) { await this._d2Send([0xE0]); this.session = false; clearTimeout(this.sessTimer); return; }
      if (sid === 0xB9 && req[1] === 0xF0) return this._d2Send([0xF9, 0xF0, ...Array.from(u.id || '9148123', (c) => c.charCodeAt(0))]);
      if (sid === 0xAE && req[1] === 0x01) {
        const d = u.dtcs || [];
        if (u.busy) await this._d2Send([0x7E, 0xAE, 0x23]);
        if (!d.length) return this._d2Send([0xEE, 0x01]);
        for (let i = 0; i < d.length; i += 12) await this._d2Send([0xEE, 0x01, ...d.slice(i, i + 12)]);
        return;
      }
      this._log(`D2 service ${sid.toString(16)} not supported -> 7F`);
      return this._d2Send([0x7F, sid, 0x11]);
    }
  }

  const api = { SimTransport };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.V850Sim = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
