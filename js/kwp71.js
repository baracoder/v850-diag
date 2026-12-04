/*
 * KWP71 (Bosch keyword protocol 71) client – READ ONLY.
 *
 * Implements: 5-baud init via UART break, key-byte handshake, byte-wise
 * complement handshake, block exchange, keep-alive, and the
 * "read DTCs" (0x07) request.
 *
 * It intentionally has no code path that sends 0x05 (clear DTCs) or
 * 0x02 (write memory). See docs/kwp71-protocol.md.
 */
(function (root) {
  'use strict';

  const sleep = (ms) => new Promise((r) => setTimeout(r, Math.max(0, ms)));
  const now = () => performance.now();
  const hex = (b) => b.toString(16).toUpperCase().padStart(2, '0');
  const hexs = (arr) => Array.from(arr, hex).join(' ');

  const TITLE = {
    READ_RAM: 0x01,
    READ_ROM: 0x03,
    END_SESSION: 0x06,
    READ_DTC: 0x07,
    READ_ADC: 0x08,
    ACK: 0x09,
    NAK: 0x0A,
    ADC_RESP: 0xFB,
    DTC_RESP: 0xFC,
    ROM_RESP: 0xFD,
    RAM_RESP: 0xFE,
  };
  // Titles this client is allowed to send. Anything else is refused.
  const ALLOWED_TX_TITLES = new Set([TITLE.READ_RAM, TITLE.READ_ROM, TITLE.READ_DTC, TITLE.READ_ADC, TITLE.ACK]);

  const ETX = 0x03;

  class KwpError extends Error {
    constructor(msg, code) { super(msg); this.code = code || 'KWP'; }
  }

  const DEFAULTS = {
    idleBeforeInitMs: 300,   // bus idle before 5-baud address (T_R0)
    bitMs: 200,              // 5 baud
    syncTimeoutMs: 600,      // stop bit -> 0x55 (spec 80..210ms, generous)
    keyByteTimeoutMs: 150,   // between 0x55 / KB1 / KB2
    kb2ComplementDelayMs: 30,// KB2 -> ~KB2 (spec 25..50ms)
    firstBlockTimeoutMs: 1500,
    interByteTimeoutMs: 150, // waiting for the next byte / complement inside a block
    echoTimeoutMs: 120,
    blockTimeoutMs: 1500,    // waiting for the ECU's next block
    keepAliveMs: 500,
    echo: 'auto',            // 'auto' | 'on' | 'off'
    maxIdBlocks: 16,
    maxRespBlocks: 32,
  };

  class Kwp71Session {
    constructor(transport, log, opts) {
      this.t = transport;
      this.log = log || (() => {});
      this.o = Object.assign({}, DEFAULTS, opts || {});
      this.echo = this.o.echo === 'on' ? true : this.o.echo === 'off' ? false : null;
      this.counter = 0;
      this.connected = false;
      this.keyBytes = null;
      this.idBlocks = [];
      this._lock = Promise.resolve();
      this._kaTimer = null;
      this.onDisconnect = null;
    }

    // ---- serialisation of bus access -------------------------------------
    _exclusive(fn) {
      const run = this._lock.then(fn, fn);
      this._lock = run.catch(() => {});
      return run;
    }

    // ---- low level ----------------------------------------------------------
    async _sendRaw(b) {
      await this.t.write([b]);
      if (this.echo === false) return;
      const e = await this.t.readByte(this.o.echoTimeoutMs);
      if (this.echo === null) {
        // auto-detect on first transmitted byte
        if (e === b) {
          this.echo = true;
          this.log('info', 'adapter echoes TX bytes (normal for KKL cables)');
        } else {
          this.echo = false;
          this.log('info', 'adapter does not echo TX bytes');
          if (e !== null) this.t.unread(e);
        }
        return;
      }
      if (e === null) throw new KwpError(`no echo for TX byte ${hex(b)} – K-line not powered / wrong pin?`, 'ECHO');
      if (e !== b) throw new KwpError(`echo mismatch: sent ${hex(b)}, read back ${hex(e)} (bus collision?)`, 'ECHO');
    }

    async _readByte(timeout, what) {
      const b = await this.t.readByte(timeout);
      if (b === null) throw new KwpError(`timeout waiting for ${what}`, 'TIMEOUT');
      return b;
    }

    // ---- 5 baud init ---------------------------------------------------------
    async _fiveBaud(addr) {
      // 7 data bits + odd parity (ISO 9141 style); if addr > 0x7F send 8 raw bits.
      const bits = [];
      if (addr <= 0x7F) {
        let ones = 0;
        for (let i = 0; i < 7; i++) { const v = (addr >> i) & 1; bits.push(v); ones += v; }
        bits.push(ones % 2 === 0 ? 1 : 0);
      } else {
        for (let i = 0; i < 8; i++) bits.push((addr >> i) & 1);
      }
      // line levels: start=0, data bits, stop=1. break on == line low.
      const levels = [0, ...bits];
      this.log('tx', `5-baud address ${hex(addr)} (bits LSB first: ${bits.join('')})`);
      const t0 = now();
      let cur = null;
      for (let i = 0; i < levels.length; i++) {
        const lvl = levels[i];
        const target = t0 + i * this.o.bitMs;
        await sleep(target - now());
        if (lvl !== cur) { await this.t.setBreak(lvl === 0); cur = lvl; }
      }
      // stop bit: release the line exactly at the end of the last data bit
      await sleep(t0 + levels.length * this.o.bitMs - now());
      await this.t.setBreak(false);
      // drop whatever the break produced on our own RX (echo of the init)
      await sleep(5);
      this.t.flushInput();
    }

    // ---- block layer ---------------------------------------------------------
    async _sendBlock(title, data) {
      if (!ALLOWED_TX_TITLES.has(title)) throw new KwpError(`refusing to send block title ${hex(title)} (read-only tool)`, 'POLICY');
      data = data || [];
      this.counter = (this.counter + 1) & 0xFF;
      const blk = [data.length + 3, this.counter, title, ...data, ETX];
      this.log('tx', `block ${hexs(blk)}`);
      for (let i = 0; i < blk.length; i++) {
        await this._sendRaw(blk[i]);
        if (i === blk.length - 1) break; // ETX: no complement
        const c = await this._readByte(this.o.interByteTimeoutMs, `complement of ${hex(blk[i])}`);
        if (c !== (~blk[i] & 0xFF)) throw new KwpError(`bad complement: sent ${hex(blk[i])}, got ${hex(c)}`, 'COMPLEMENT');
      }
    }

    async _recvBlock(firstTimeout) {
      const len = await this._readByte(firstTimeout, 'block start');
      if (len < 3) throw new KwpError(`invalid block length ${hex(len)}`, 'FRAME');
      const blk = [len];
      await this._sendRaw(~len & 0xFF);
      for (let i = 1; i <= len; i++) {
        const b = await this._readByte(this.o.interByteTimeoutMs, `block byte ${i}/${len}`);
        blk.push(b);
        if (i === len) {
          if (b !== ETX) throw new KwpError(`block end is ${hex(b)}, expected 03`, 'FRAME');
          break;
        }
        await this._sendRaw(~b & 0xFF);
      }
      this.log('rx', `block ${hexs(blk)}`);
      const cnt = blk[1];
      const expected = (this.counter + 1) & 0xFF;
      if (this.counter !== 0 && cnt !== expected) this.log('warn', `block counter ${hex(cnt)}, expected ${hex(expected)}`);
      this.counter = cnt;
      return { counter: cnt, title: blk[2], data: blk.slice(3, blk.length - 1), raw: blk };
    }

    // Receive blocks, ACKing each, until the ECU sends ACK. Returns the non-ACK blocks.
    async _recvTelegram(firstTimeout, maxBlocks) {
      const blocks = [];
      let timeout = firstTimeout;
      for (let n = 0; n < maxBlocks; n++) {
        const b = await this._recvBlock(timeout);
        if (b.title === TITLE.ACK) return blocks;
        if (b.title === TITLE.NAK) { blocks.push(b); return blocks; }
        blocks.push(b);
        await this._sendBlock(TITLE.ACK);
        timeout = this.o.blockTimeoutMs;
      }
      throw new KwpError('ECU keeps sending blocks (too many)', 'FRAME');
    }

    // ---- public API --------------------------------------------------------
    /** Wake the ECU. Returns {keyBytes, idBlocks}. Throws KwpError on failure. */
    async connect(addr, baud) {
      return this._exclusive(async () => {
        this.counter = 0;
        this.connected = false;
        await this.t.reopen(baud);
        // wait for an idle bus (ECU may still be finishing a previous session)
        this.t.flushInput();
        let idleSince = now();
        const deadline = now() + 3000;
        while (now() - idleSince < this.o.idleBeforeInitMs) {
          const b = await this.t.readByte(20);
          if (b !== null) idleSince = now();
          if (now() > deadline) break;
        }
        await this._fiveBaud(addr);

        const sync = await this.t.readByte(this.o.syncTimeoutMs);
        if (sync === null) throw new KwpError(`no response to address ${hex(addr)} @ ${baud} baud`, 'NOSYNC');
        if (sync !== 0x55) {
          // collect a few more bytes for the log, they help guessing the baud rate
          const junk = [sync];
          for (let i = 0; i < 4; i++) { const b = await this.t.readByte(60); if (b === null) break; junk.push(b); }
          throw new KwpError(`got ${hexs(junk)} instead of sync 55 – ECU answered, but probably at another baud rate`, 'BADSYNC');
        }
        const kb1 = await this._readByte(this.o.keyByteTimeoutMs, 'key byte 1');
        const kb2 = await this._readByte(this.o.keyByteTimeoutMs, 'key byte 2');
        this.keyBytes = [kb1, kb2];
        this.log('rx', `sync 55, key bytes ${hex(kb1)} ${hex(kb2)}${kb1 === 0xAB && kb2 === 0x02 ? ' (KWP71)' : ''}`);
        await sleep(this.o.kb2ComplementDelayMs);
        this.log('tx', `~KB2 = ${hex(~kb2 & 0xFF)}`);
        await this._sendRaw(~kb2 & 0xFF);

        this.idBlocks = await this._recvTelegram(this.o.firstBlockTimeoutMs, this.o.maxIdBlocks);
        this.connected = true;
        this._startKeepAlive();
        return { keyBytes: this.keyBytes, idBlocks: this.idBlocks };
      });
    }

    _startKeepAlive() {
      this._stopKeepAlive();
      const tick = async () => {
        if (!this.connected) return;
        try {
          await this._exclusive(async () => {
            if (!this.connected) return;
            await this._sendBlock(TITLE.ACK);
            const r = await this._recvTelegram(this.o.blockTimeoutMs, this.o.maxRespBlocks);
            if (r.length) this.log('warn', `unexpected blocks during keep-alive: ${r.map((b) => hexs(b.raw)).join(' | ')}`);
          });
        } catch (e) {
          this._lost(e);
          return;
        }
        if (this.connected) this._kaTimer = setTimeout(tick, this.o.keepAliveMs);
      };
      this._kaTimer = setTimeout(tick, this.o.keepAliveMs);
    }

    _stopKeepAlive() {
      if (this._kaTimer) clearTimeout(this._kaTimer);
      this._kaTimer = null;
    }

    _lost(e) {
      if (!this.connected) return;
      this.connected = false;
      this._stopKeepAlive();
      this.log('error', `session lost: ${e.message}`);
      if (this.onDisconnect) this.onDisconnect(e);
    }

    async _request(title, data) {
      if (!this.connected) throw new KwpError('not connected', 'STATE');
      return this._exclusive(async () => {
        try {
          await this._sendBlock(title, data);
          return await this._recvTelegram(this.o.blockTimeoutMs, this.o.maxRespBlocks);
        } catch (e) {
          this._lost(e);
          throw e;
        }
      });
    }

    /** Read stored DTCs. Returns {bytes, blocks, nak}. bytes = concatenated payload. */
    async readDtcs() {
      const blocks = await this._request(TITLE.READ_DTC);
      if (blocks.some((b) => b.title === TITLE.NAK)) return { bytes: [], blocks, nak: true };
      const bytes = [];
      for (const b of blocks) if (b.title === TITLE.DTC_RESP) bytes.push(...b.data);
      return { bytes, blocks, nak: false };
    }

    /** Read one ADC channel (read-only). Returns 2 raw bytes or null on NAK. */
    async readAdc(channel) {
      const blocks = await this._request(TITLE.READ_ADC, [channel & 0xFF]);
      const r = blocks.find((b) => b.title === TITLE.ADC_RESP);
      return r ? r.data : null;
    }

    /** Stop talking; the ECU drops the session after ~1 s of silence. */
    async disconnect() {
      this._stopKeepAlive();
      const was = this.connected;
      this.connected = false;
      await this._lock;
      if (was) await sleep(1200);
    }
  }

  /** Split the DTC payload into records. [0x00] alone means "no DTCs". */
  function splitDtcRecords(bytes, recordSize) {
    if (!bytes.length || (bytes.length === 1 && bytes[0] === 0)) return [];
    const out = [];
    for (let i = 0; i < bytes.length; i += recordSize) out.push(bytes.slice(i, i + recordSize));
    return out;
  }

  /** Turn ID blocks into readable strings. */
  function describeIdBlocks(blocks) {
    return blocks.map((b) => {
      const printable = b.data.length && b.data.every((c) => c >= 0x20 && c < 0x7F);
      return {
        title: b.title,
        hex: hexs(b.data),
        ascii: printable ? String.fromCharCode(...b.data) : null,
      };
    });
  }

  const api = { Kwp71Session, KwpError, TITLE, DEFAULTS, splitDtcRecords, describeIdBlocks, hex, hexs };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.V850Kwp71 = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
