/*
 * Blink-code ("flash code") reader.
 *
 * The diagnostic line idles high (pull-up). The diagnostic box button grounds
 * it; the ECU answers by pulling the line low once per LED flash.
 *
 * - "Pressing the button" = UART break for pressMs (hard-limited to 1000..2500 ms;
 *   holding > 5 s would start the erase procedure).
 * - Passive detection: every time the ECU pulls the line low the UART sees a
 *   break / framing error / 0x00 byte -> we get one or more events at the start
 *   of each flash.
 * - Active detection (optional): transmit 0xFF periodically and look at the
 *   echo. 0xFF echoed = line high, anything else = line low. Gives both edges.
 */
(function (root) {
  'use strict';

  const sleep = (ms) => new Promise((r) => setTimeout(r, Math.max(0, ms)));
  const now = () => performance.now();

  const PRESS_MIN = 1000;
  const PRESS_MAX = 2500;

  const FLASH_DEFAULTS = {
    pressMs: 1500,
    mergeMs: 400,      // events closer than this (chained) belong to the same flash
    digitGapMs: 2000,  // start-to-start gap larger than this = next digit
    endGapMs: 4500,    // silence after the 3rd digit -> code done
    maxWaitMs: 30000,  // per code
    firstFlashTimeoutMs: 8000,
    ignoreAfterPressMs: 250,
    activeIntervalMs: 25,
  };

  /** Merge raw line-low event times into flash start times. */
  function eventsToFlashes(times, mergeMs) {
    const out = [];
    let last = -Infinity;
    for (const t of [...times].sort((a, b) => a - b)) {
      if (t - last > mergeMs) out.push(t);
      last = t;
    }
    return out;
  }

  /** Group flash start times into digits. Returns array of digit counts. */
  function flashesToDigits(flashes, digitGapMs) {
    const digits = [];
    let count = 0;
    for (let i = 0; i < flashes.length; i++) {
      if (i > 0 && flashes[i] - flashes[i - 1] > digitGapMs) { digits.push(count); count = 0; }
      count++;
    }
    if (count) digits.push(count);
    return digits;
  }

  function digitsToCode(digits) {
    if (digits.length !== 3 || digits.some((d) => d < 1 || d > 9)) return null;
    return digits.join('-');
  }

  class FlashReader {
    constructor(transport, log, opts) {
      this.t = transport;
      this.log = log || (() => {});
      this.o = Object.assign({}, FLASH_DEFAULTS, opts || {});
      this.mode = 'passive';
      this.events = [];        // raw line-low times
      this.ignoreUntil = 0;
      this.onFlash = null;     // UI callback (t)
      this.onLevel = null;     // UI callback (isLow) – active mode only
      this._unsub = null;
      this._activeRun = false;
      this._lastLevel = null;
      this.abort = false;
    }

    /**
     * mode: 'auto' (active if the adapter echoes, else passive), 'active', 'passive'
     */
    async start(mode) {
      this.abort = false;
      // 10400 baud: one byte ~1 ms so a 0.3 s+ low gives a clear break,
      // and active sampling pulses are only ~96 us long.
      await this.t.reopen(10400);
      this.t.flushInput();
      this.events = [];
      mode = mode || 'auto';
      if (mode === 'auto') {
        await this.t.write([0xFF]);
        const e = await this.t.readByte(150);
        this.t.flushInput();
        mode = e === 0xFF ? 'active' : 'passive';
        this.log('info', e === 0xFF
          ? 'adapter echo OK, K-line is powered -> active line sampling'
          : `no clean echo (${e === null ? 'none' : e.toString(16)}) -> passive break detection`);
      }
      this.mode = mode;
      if (this._unsub) this._unsub();
      this._unsub = this.t.onLineEvent((ev) => {
        if (this.mode === 'passive') this._lowEvent(ev.t);
        else this._sampleSawLow = true;
      });
      if (this.mode === 'active') {
        this._activeRun = true;
        this._activeLoop();
      }
      return this.mode;
    }

    async stop() {
      this.abort = true;
      this._activeRun = false;
      if (this._unsub) { this._unsub(); this._unsub = null; }
      await sleep(this.o.activeIntervalMs * 3);
      try { await this.t.setBreak(false); } catch (_) {}
    }

    _lowEvent(t) {
      if (t < this.ignoreUntil) return;
      const last = this.events[this.events.length - 1];
      this.events.push(t);
      if (this.onFlash && (last === undefined || t - last > this.o.mergeMs)) this.onFlash(t);
    }

    async _activeLoop() {
      while (this._activeRun) {
        if (this._pressing) { await sleep(this.o.activeIntervalMs); continue; }
        const t0 = now();
        try {
          this._sampleSawLow = false;
          await this.t.write([0xFF]);
          const e = await this.t.readByte(40);
          const t = now();
          let low;
          if (e === 0xFF) low = false;
          else if (e !== null || this._sampleSawLow) low = true;  // 0x00 / garbage / break
          else low = null;                                        // no echo at all
          if (low !== this._lastLevel) {
            if (low === true) this._lowEvent(t);
            if (this.onLevel) this.onLevel(low);
            this._lastLevel = low;
          }
          this.t.flushInput();
        } catch (e) {
          this.log('error', `active sampling: ${e.message}`);
          await sleep(200);
        }
        await sleep(this.o.activeIntervalMs - (now() - t0));
      }
    }

    /** Emulate a short button press on the diagnostic box. */
    async press(ms) {
      // hard limits: >= 1 s so the ECU registers it, <= 2.5 s so it can never
      // turn into the > 5 s "erase codes" press
      const dur = Math.min(PRESS_MAX, Math.max(PRESS_MIN, ms || this.o.pressMs));
      this._pressing = true;
      this.log('tx', `button press ${dur} ms (line held low)`);
      try {
        this.ignoreUntil = Infinity;
        await this.t.setBreak(true);
        await sleep(dur);
      } finally {
        await this.t.setBreak(false);
        this._pressing = false;
      }
      await sleep(this.o.ignoreAfterPressMs);
      this.t.flushInput();
      this.ignoreUntil = now();
      this._lastLevel = null;
      this.events = [];
    }

    /** Wait for one complete 3-digit code after a press. */
    async collectCode() {
      const start = now();
      for (;;) {
        if (this.abort) throw new Error('aborted');
        await sleep(100);
        const flashes = eventsToFlashes(this.events, this.o.mergeMs);
        const t = now();
        if (!flashes.length) {
          if (t - start > this.o.firstFlashTimeoutMs) return { code: null, digits: [], flashes, reason: 'no flashes seen' };
          continue;
        }
        const digits = flashesToDigits(flashes, this.o.digitGapMs);
        const silence = t - flashes[flashes.length - 1];
        if (digits.length >= 3 && silence > this.o.endGapMs) {
          return { code: digitsToCode(digits.slice(0, 3)), digits, flashes };
        }
        if (silence > this.o.endGapMs * 2) {
          return { code: digitsToCode(digits), digits, flashes, reason: 'incomplete code' };
        }
        if (t - start > this.o.maxWaitMs) return { code: digitsToCode(digits), digits, flashes, reason: 'timeout' };
      }
    }

    /**
     * Diagnostic test mode 3 (component activation): three presses of
     * ~1 s, 1..3 s apart. The ECU then cycles fan, injectors, IAC valve,
     * EVAP purge valve, ... one after another. No code is produced; the
     * test ends when the ignition is switched off.
     */
    async actuatorTest(opts) {
      const o = Object.assign({ presses: 3, pressMs: 1200, gapMs: 1500 }, opts || {});
      const gap = Math.min(2500, Math.max(1100, o.gapMs));  // must stay within 1..3 s
      for (let i = 0; i < o.presses; i++) {
        if (this.abort) throw new Error('aborted');
        this.log('info', `mode ${o.presses}: press ${i + 1}/${o.presses}`);
        if (this.onPress) this.onPress(i);
        await this.press(o.pressMs);
        if (i < o.presses - 1) await sleep(gap - this.o.ignoreAfterPressMs);
      }
    }

    /** Press, read, repeat until a code repeats or 1-1-1 / 14 codes. */
    async readAll(onCode) {
      const codes = [];
      for (let i = 0; i < 14; i++) {
        if (this.abort) break;
        await this.press();
        const r = await this.collectCode();
        if (onCode) onCode(r, i);
        if (!r.code) break;
        if (r.code === '1-1-1') { if (!codes.length) codes.push(r.code); break; }
        if (codes.includes(r.code)) break; // list wrapped around
        codes.push(r.code);
        await sleep(800);
      }
      return codes;
    }
  }

  const api = { FlashReader, eventsToFlashes, flashesToDigits, digitsToCode, FLASH_DEFAULTS, PRESS_MIN, PRESS_MAX };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.V850Flash = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
