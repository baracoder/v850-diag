/*
 * Web Serial transport for a KKL (K-line) adapter.
 *
 * Exposes a byte-queue API that the protocol code uses:
 *   open(baud) / reopen(baud) / close()
 *   setBreak(on)        -> drive the K-line low (on) or release it (off)
 *   write(bytes)
 *   readByte(timeoutMs) -> number | null on timeout
 *   unread(byte)        -> push a byte back to the front of the queue
 *   flushInput()
 *   onLineEvent(cb)     -> cb({t, kind}) whenever the line is seen low
 *                          (break / framing error / 0x00 byte)
 *
 * The simulator (sim.js) implements the same interface.
 */
(function (root) {
  'use strict';

  const now = () => performance.now();
  const sleep = (ms) => new Promise((r) => setTimeout(r, Math.max(0, ms)));

  class WebSerialTransport {
    constructor(port, log) {
      this.port = port;
      this.log = log || (() => {});
      this.baud = 0;
      this.isOpen = false;
      this.queue = [];          // {b, t}
      this.waiter = null;       // resolve fn of pending readByte
      this.lineListeners = [];
      this.reader = null;
      this.readLoopDone = null;
      this.closing = false;
    }

    get name() {
      const i = this.port.getInfo ? this.port.getInfo() : {};
      if (i.usbVendorId !== undefined) {
        const h = (n) => n.toString(16).padStart(4, '0');
        return `USB ${h(i.usbVendorId)}:${h(i.usbProductId)}`;
      }
      return 'serial port';
    }

    onLineEvent(cb) {
      this.lineListeners.push(cb);
      return () => { this.lineListeners = this.lineListeners.filter((x) => x !== cb); };
    }

    _emitLine(kind, t) {
      for (const cb of this.lineListeners) {
        try { cb({ t, kind }); } catch (e) { console.error(e); }
      }
    }

    async open(baud) {
      if (this.isOpen && this.baud === baud) return;
      if (this.isOpen) await this.close();
      await this.port.open({
        baudRate: baud, dataBits: 8, stopBits: 1, parity: 'none',
        flowControl: 'none', bufferSize: 4096,
      });
      // KKL cables are powered from the K-line side; keep DTR/RTS in a defined state.
      try { await this.port.setSignals({ dataTerminalReady: true, requestToSend: false, break: false }); } catch (e) { /* not fatal */ }
      this.baud = baud;
      this.isOpen = true;
      this.closing = false;
      this.queue = [];
      this.readLoopDone = this._readLoop();
      this.log('info', `port open @ ${baud} baud`);
    }

    async reopen(baud) {
      if (this.isOpen && this.baud === baud) return;
      await this.close();
      await this.open(baud);
    }

    async _readLoop() {
      while (this.port.readable && !this.closing) {
        let reader;
        try {
          reader = this.port.readable.getReader();
        } catch (e) {
          await sleep(5);
          continue;
        }
        this.reader = reader;
        try {
          for (;;) {
            const { value, done } = await reader.read();
            if (done) break;
            if (!value) continue;
            const t = now();
            for (const b of value) {
              if (b === 0x00) this._emitLine('zero', t);
              this._push(b, t);
            }
          }
        } catch (e) {
          const t = now();
          const name = (e && e.name) || 'Error';
          if (name === 'BreakError' || name === 'FramingError' || name === 'ParityError') {
            this._emitLine(name, t);
          } else if (name === 'BufferOverrunError') {
            this.log('warn', 'serial buffer overrun');
          } else if (!this.closing) {
            this.log('error', `serial read error: ${name}: ${e.message}`);
            // Fatal (device lost etc.)
            try { reader.releaseLock(); } catch (_) {}
            this.reader = null;
            break;
          }
        }
        try { reader.releaseLock(); } catch (_) {}
        this.reader = null;
      }
    }

    _push(b, t) {
      if (this.waiter) {
        const w = this.waiter;
        this.waiter = null;
        clearTimeout(w.timer);
        w.resolve(b);
      } else {
        this.queue.push({ b, t });
      }
    }

    readByte(timeoutMs) {
      if (this.queue.length) return Promise.resolve(this.queue.shift().b);
      return new Promise((resolve) => {
        const w = { resolve, timer: null };
        w.timer = setTimeout(() => {
          if (this.waiter === w) this.waiter = null;
          resolve(null);
        }, timeoutMs);
        this.waiter = w;
      });
    }

    unread(b) { this.queue.unshift({ b, t: now() }); }

    flushInput() { this.queue = []; }

    async write(bytes) {
      const data = bytes instanceof Uint8Array ? bytes : Uint8Array.from(bytes);
      const w = this.port.writable.getWriter();
      try { await w.write(data); } finally { w.releaseLock(); }
    }

    async setBreak(on) {
      await this.port.setSignals({ break: !!on });
    }

    async close() {
      if (!this.isOpen) return;
      this.closing = true;
      try { await this.port.setSignals({ break: false }); } catch (_) {}
      if (this.reader) {
        try { await this.reader.cancel(); } catch (_) {}
      }
      try { await this.readLoopDone; } catch (_) {}
      if (this.waiter) { clearTimeout(this.waiter.timer); this.waiter.resolve(null); this.waiter = null; }
      try { await this.port.close(); } catch (e) { this.log('warn', `close: ${e.message}`); }
      this.isOpen = false;
      this.baud = 0;
      this.log('info', 'port closed');
    }
  }

  const api = { WebSerialTransport, sleep, now };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.V850Serial = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
