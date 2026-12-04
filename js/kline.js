/*
 * Shared K-line helpers: hex formatting, 5-baud address init via UART break,
 * and echo-aware single-byte transmit (KKL adapters echo every TX byte).
 */
(function (root) {
  'use strict';

  const sleep = (ms) => new Promise((r) => setTimeout(r, Math.max(0, ms)));
  const now = () => performance.now();
  const hex = (b) => b.toString(16).toUpperCase().padStart(2, '0');
  const hexs = (arr) => Array.from(arr, hex).join(' ');

  class KLineError extends Error {
    constructor(msg, code) { super(msg); this.code = code || 'KLINE'; }
  }

  /**
   * Send `addr` at 5 baud: start bit, 7 data bits LSB first, odd parity, stop bit.
   * Break on = line low. Discards whatever the break produced on our own RX.
   */
  async function fiveBaudInit(t, addr, log, bitMs) {
    bitMs = bitMs || 200;
    let ones = 0;
    const bits = [];
    for (let i = 0; i < 7; i++) { const v = (addr >> i) & 1; bits.push(v); ones += v; }
    bits.push(ones % 2 === 0 ? 1 : 0);
    const levels = [0, ...bits];
    if (log) log('tx', `5-baud address ${hex(addr)} (bits LSB first: ${bits.join('')})`);
    const t0 = now();
    let cur = null;
    for (let i = 0; i < levels.length; i++) {
      await sleep(t0 + i * bitMs - now());
      if (levels[i] !== cur) { await t.setBreak(levels[i] === 0); cur = levels[i]; }
    }
    await sleep(t0 + levels.length * bitMs - now());
    await t.setBreak(false);
    await sleep(5);
    t.flushInput();
  }

  /** Wait until the bus has been quiet for idleMs (max ~3 s). */
  async function waitIdle(t, idleMs) {
    t.flushInput();
    let idleSince = now();
    const deadline = now() + 3000;
    while (now() - idleSince < idleMs && now() < deadline) {
      const b = await t.readByte(20);
      if (b !== null) idleSince = now();
    }
  }

  /**
   * Byte writer that consumes the adapter echo. echo: true/false/null(auto-detect).
   */
  class EchoWriter {
    constructor(t, log, echo, echoTimeoutMs) {
      this.t = t;
      this.log = log || (() => {});
      this.echo = echo === 'on' ? true : echo === 'off' ? false : null;
      this.timeout = echoTimeoutMs || 120;
    }
    async send(b) {
      await this.t.write([b]);
      if (this.echo === false) return;
      const e = await this.t.readByte(this.timeout);
      if (this.echo === null) {
        if (e === b) { this.echo = true; this.log('info', 'adapter echoes TX bytes (normal for KKL cables)'); }
        else { this.echo = false; this.log('info', 'adapter does not echo TX bytes'); if (e !== null) this.t.unread(e); }
        return;
      }
      if (e === null) throw new KLineError(`no echo for TX byte ${hex(b)}. K-line not powered or wrong pin?`, 'ECHO');
      if (e !== b) throw new KLineError(`echo mismatch: sent ${hex(b)}, read back ${hex(e)} (bus collision?)`, 'ECHO');
    }
  }

  const api = { sleep, now, hex, hexs, KLineError, fiveBaudInit, waitIdle, EchoWriter };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.V850KLine = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
