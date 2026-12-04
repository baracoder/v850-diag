/*
 * Volvo "D2" / KWP D3 B0 over K-line (OBD-II pin 7, 10400 baud) – READ ONLY.
 * Used by '96–'98 850/S70/V70/C70 units: ABS, SRS, COMBI, AW50-42, ECC,
 * immobilizer, power seats, Motronic 4.4, MSA 15.7, ...
 *
 * Init: 5-baud ECU address (7O1) -> 55 D3 B0 -> tester ~B0 (4F) -> ECU ~addr.
 * Frame: [0x80 + n] [target] [source] [data ...] [checksum]
 *        n = number of data bytes + 1 (the checksum), checksum = sum of all
 *        previous bytes & 0xFF. Tester address 0x13.
 * Positive response SID = request SID ^ 0x40, 7F = negative, 7E xx 23 = busy.
 * See docs/d2-protocol.md.
 */
(function (root) {
  'use strict';
  const K = (typeof module !== 'undefined' && module.exports) ? require('./kline.js') : root.V850KLine;
  const { sleep, now, hex, hexs, KLineError, fiveBaudInit, waitIdle, EchoWriter } = K;

  const TESTER = 0x13;
  const SID = {
    STOP: 0xA0, TESTER_PRESENT: 0xA1, READ_DTC: 0xAE, READ_NV: 0xB9,
  };
  // Read-only allow-list. Never: AF (clear DTCs), B0 (I/O control), B2 (routines), writes.
  const ALLOWED = new Set([SID.STOP, SID.TESTER_PRESENT, SID.READ_DTC, SID.READ_NV]);

  const ECUS = [
    { addr: 0x01, id: 'abs', name: 'ABS (anti-lock brakes)', mn: 'ABS' },
    { addr: 0x58, id: 'srs', name: 'SRS (airbags)', mn: 'SRS' },
    { addr: 0x51, id: 'combi', name: 'COMBI (instrument cluster)', mn: 'CI' },
    { addr: 0x6E, id: 'aw50', name: 'AW 50-42 automatic gearbox', mn: 'AT' },
    { addr: 0x29, id: 'ecc', name: 'ECC (climate control)', mn: 'ECC' },
    { addr: 0x41, id: 'immo', name: 'Immobilizer', mn: 'IMM' },
    { addr: 0x2E, id: 'psl', name: 'Power seat left', mn: 'PSL' },
    { addr: 0x2F, id: 'psr', name: 'Power seat right', mn: 'PSR' },
    { addr: 0x2D, id: 'vgla', name: 'VGLA (alarm)', mn: 'GLA' },
    { addr: 0x7A, id: 'm44', name: 'Motronic 4.4 engine (not on 10V)', mn: 'EFI' },
    { addr: 0x11, id: 'msa', name: 'MSA 15.7 diesel engine', mn: 'EFI' },
    { addr: 0x18, id: 'add', name: '912-D fuel-driven heater', mn: 'HEA' },
  ];

  const DEFAULTS = {
    baud: 10400,
    idleBeforeInitMs: 300,
    syncTimeoutMs: 600,
    keyByteTimeoutMs: 150,
    kb2ComplementDelayMs: 30,   // W4: 25..50 ms
    addrComplementTimeoutMs: 300,
    p3Ms: 60,                   // gap before each request (P3 min 55 ms)
    responseTimeoutMs: 1000,    // first byte of a response
    interByteTimeoutMs: 100,
    keepAliveMs: 2000,
    echo: 'auto',
  };

  class D2Session {
    constructor(transport, log, opts) {
      this.t = transport;
      this.log = log || (() => {});
      this.o = Object.assign({}, DEFAULTS, opts || {});
      this.w = new EchoWriter(transport, this.log, this.o.echo);
      this.ecu = null;
      this.connected = false;
      this._lock = Promise.resolve();
      this._kaTimer = null;
      this._lastTx = 0;
      this.onDisconnect = null;
    }

    _exclusive(fn) {
      const run = this._lock.then(fn, fn);
      this._lock = run.catch(() => {});
      return run;
    }

    async _readByte(timeout, what) {
      const b = await this.t.readByte(timeout);
      if (b === null) throw new KLineError(`timeout waiting for ${what}`, 'TIMEOUT');
      return b;
    }

    /** Wake one ECU. Returns {keyBytes}. */
    async connect(addr) {
      return this._exclusive(async () => {
        this.connected = false;
        this.ecu = addr;
        await this.t.reopen(this.o.baud);
        await waitIdle(this.t, this.o.idleBeforeInitMs);
        await fiveBaudInit(this.t, addr, this.log);
        const sync = await this.t.readByte(this.o.syncTimeoutMs);
        if (sync === null) throw new KLineError(`no answer from ECU ${hex(addr)}`, 'NOSYNC');
        if (sync !== 0x55) throw new KLineError(`ECU ${hex(addr)}: got ${hex(sync)} instead of sync 55`, 'BADSYNC');
        const kb1 = await this._readByte(this.o.keyByteTimeoutMs, 'key byte 1');
        const kb2 = await this._readByte(this.o.keyByteTimeoutMs, 'key byte 2');
        this.log('rx', `sync 55, key bytes ${hex(kb1)} ${hex(kb2)}${kb1 === 0xD3 && kb2 === 0xB0 ? ' (D2)' : ''}`);
        await sleep(this.o.kb2ComplementDelayMs);
        await this.w.send(~kb2 & 0xFF);
        const ac = await this.t.readByte(this.o.addrComplementTimeoutMs);
        if (ac === null) throw new KLineError(`ECU ${hex(addr)} did not confirm (no ~address)`, 'NOCONFIRM');
        if (ac !== (~addr & 0xFF)) this.log('warn', `address complement ${hex(ac)}, expected ${hex(~addr & 0xFF)}`);
        else this.log('rx', `~address ${hex(ac)}: session open`);
        this._lastTx = now();
        this.connected = true;
        this.keyBytes = [kb1, kb2];
        this._startKeepAlive();
        return { keyBytes: this.keyBytes };
      });
    }

    async _sendFrame(data) {
      if (!ALLOWED.has(data[0])) throw new KLineError(`refusing to send service ${hex(data[0])} (read-only tool)`, 'POLICY');
      const f = [0x80 + data.length + 1, this.ecu, TESTER, ...data];
      f.push(f.reduce((a, b) => a + b, 0) & 0xFF);
      await sleep(this.o.p3Ms - (now() - this._lastTx));
      this.t.flushInput();
      this.log('tx', hexs(f));
      for (const b of f) await this.w.send(b);
      this._lastTx = now();
    }

    async _recvFrame(timeout) {
      const fmt = await this._readByte(timeout, 'response');
      const n = fmt & 0x3F;
      const f = [fmt];
      for (let i = 0; i < n + 2; i++) f.push(await this._readByte(this.o.interByteTimeoutMs, `response byte ${i + 2}`));
      this._lastTx = now();
      this.log('rx', hexs(f));
      const cs = f.slice(0, -1).reduce((a, b) => a + b, 0) & 0xFF;
      if (cs !== f[f.length - 1]) this.log('warn', `checksum ${hex(f[f.length - 1])}, expected ${hex(cs)}`);
      return { target: f[1], source: f[2], data: f.slice(3, -1) };
    }

    /** Send a request and return the final response data (busy responses skipped). */
    async _request(data, extraFrames) {
      if (!ALLOWED.has(data[0])) throw new KLineError(`refusing to send service ${hex(data[0])} (read-only tool)`, 'POLICY');
      if (!this.connected) throw new KLineError('not connected', 'STATE');
      return this._exclusive(async () => {
        try {
          await this._sendFrame(data);
          const frames = [];
          let r;
          for (let i = 0; i < 20; i++) {
            r = await this._recvFrame(this.o.responseTimeoutMs);
            if (r.target !== TESTER) continue;
            if (r.data[0] === 0x7E && r.data[2] === 0x23) continue; // busy, final answer follows
            break;
          }
          frames.push(r);
          // multi-frame answers (e.g. > 12 DTCs): keep reading while the ECU keeps talking
          if (extraFrames) {
            while (extraFrames(frames[frames.length - 1])) {
              const nx = await this.t.readByte(300);
              if (nx === null) break;
              this.t.unread(nx);
              frames.push(await this._recvFrame(300));
            }
          }
          return frames;
        } catch (e) {
          this._lost(e);
          throw e;
        }
      });
    }

    /** Read stored DTCs. Returns {raw: [bytes], negative: code|null}. */
    async readDtcs() {
      const frames = await this._request([SID.READ_DTC, 0x01], (f) => f.data[0] === 0xEE && f.data.length >= 14);
      const first = frames[0].data;
      if (first[0] === 0x7F) return { raw: [], negative: first[2] };
      const raw = [];
      for (const f of frames) if (f.data[0] === 0xEE) raw.push(...f.data.slice(2));
      return { raw, negative: null };
    }

    /** Read identification (B9 F0). Returns {hex, ascii} or null. */
    async readId() {
      const [f] = await this._request([SID.READ_NV, 0xF0]);
      if (f.data[0] !== 0xF9) return null;
      const d = f.data.slice(2);
      const ascii = d.length && d.every((c) => c >= 0x20 && c < 0x7F) ? String.fromCharCode(...d) : null;
      return { hex: hexs(d), ascii };
    }

    _startKeepAlive() {
      this._stopKeepAlive();
      const tick = async () => {
        if (!this.connected) return;
        if (now() - this._lastTx >= this.o.keepAliveMs - 100) {
          try { await this._request([SID.TESTER_PRESENT]); } catch (e) { return; }
        }
        if (this.connected) this._kaTimer = setTimeout(tick, 250);
      };
      this._kaTimer = setTimeout(tick, 250);
    }
    _stopKeepAlive() { if (this._kaTimer) clearTimeout(this._kaTimer); this._kaTimer = null; }

    _lost(e) {
      if (!this.connected) return;
      this.connected = false;
      this._stopKeepAlive();
      this.log('error', `session lost: ${e.message}`);
      if (this.onDisconnect) this.onDisconnect(e);
    }

    /** End the session politely (A0); falls back to letting it time out. */
    async disconnect() {
      this._stopKeepAlive();
      if (!this.connected) { await this._lock; return; }
      try { await this._request([SID.STOP]); } catch (_) { /* times out by itself */ }
      this.connected = false;
      await sleep(300);
    }
  }

  const api = { D2Session, ECUS, SID, TESTER, DEFAULTS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.V850D2 = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
