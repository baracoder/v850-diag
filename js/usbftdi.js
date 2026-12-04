/*
 * WebUSB driver for FTDI FT232R/FT232BM-style chips (one UART), for platforms
 * without usable Web Serial – mainly Chrome on Android (USB-OTG).
 *
 * Same interface as WebSerialTransport (see serial.js).
 *
 * FTDI vendor requests (wIndex = 0 for single-port chips):
 *   0 RESET (value 0 = reset, 1 = purge RX, 2 = purge TX)
 *   1 MODEM_CTRL (0x0101 DTR on, 0x0202 RTS on, 0x0200 RTS off)
 *   2 SET_FLOW_CTRL (0 = none)
 *   3 SET_BAUD_RATE (value = divisor low 16 bits, index = divisor bit 16)
 *   4 SET_DATA (bits | parity<<8 | stop<<11 | break<<14)
 *   9 SET_LATENCY_TIMER (ms)
 * Every bulk-IN packet (64 bytes max) starts with 2 status bytes:
 *   [0] modem status, [1] line status: 0x02 OE, 0x04 PE, 0x08 FE, 0x10 BI
 */
(function (root) {
  'use strict';

  const now = () => performance.now();
  const FRAC_CODE = [0, 3, 2, 4, 1, 5, 6, 7];

  /** FT232R/BM baud divisor (3 MHz base, 1/8 steps). Returns {value, index, actual}. */
  function ftdiDivisor(baud) {
    const d8 = Math.round((3000000 * 8) / baud);
    let int = d8 >> 3;
    let frac = d8 & 7;
    let enc;
    if (int === 1 && frac === 0) enc = 0;            // 3 Mbaud
    else if (int === 1 && frac === 4) enc = 1;       // 2 Mbaud
    else enc = int | (FRAC_CODE[frac] << 14);
    return { value: enc & 0xFFFF, index: (enc >> 16) & 0xFF, actual: 3000000 / (d8 / 8) };
  }

  class WebUsbFtdiTransport {
    constructor(device, log, opts) {
      this.dev = device;
      this.log = log || (() => {});
      this.latencyMs = (opts && opts.latencyMs) || 2;
      this.baud = 0;
      this.isOpen = false;
      this.queue = [];
      this.waiter = null;
      this.lineListeners = [];
      this.breakOn = false;
      this.running = false;
      this.port = null; // for app.js disconnect matching
    }

    get name() {
      const h = (n) => n.toString(16).padStart(4, '0');
      return `USB ${h(this.dev.vendorId)}:${h(this.dev.productId)} ${this.dev.productName || ''}`.trim();
    }

    onLineEvent(cb) {
      this.lineListeners.push(cb);
      return () => { this.lineListeners = this.lineListeners.filter((x) => x !== cb); };
    }
    _emitLine(kind, t) { for (const cb of this.lineListeners) { try { cb({ t, kind }); } catch (e) { console.error(e); } } }

    async _ctrl(request, value, index) {
      const r = await this.dev.controlTransferOut({
        requestType: 'vendor', recipient: 'device', request, value, index: index || 0,
      });
      if (r.status !== 'ok') throw new Error(`FTDI control request ${request} failed: ${r.status}`);
    }

    async _setData() {
      // 8 data bits, no parity, 1 stop bit, break bit 14
      await this._ctrl(4, 8 | (this.breakOn ? 1 << 14 : 0));
    }

    async _setBaud(baud) {
      const d = ftdiDivisor(baud);
      await this._ctrl(3, d.value, d.index);
      this.baud = baud;
      this.log('info', `baud ${baud} (actual ${Math.round(d.actual)})`);
    }

    async open(baud) {
      if (!this.isOpen) {
        await this.dev.open();
        if (this.dev.configuration === null) await this.dev.selectConfiguration(1);
        const iface = this.dev.configuration.interfaces[0];
        await this.dev.claimInterface(iface.interfaceNumber);
        const eps = iface.alternate.endpoints;
        this.epIn = (eps.find((e) => e.direction === 'in' && e.type === 'bulk') || { endpointNumber: 1 }).endpointNumber;
        this.epOut = (eps.find((e) => e.direction === 'out' && e.type === 'bulk') || { endpointNumber: 2 }).endpointNumber;
        this.packetSize = (eps.find((e) => e.direction === 'in') || { packetSize: 64 }).packetSize || 64;
        await this._ctrl(0, 0);                  // reset
        await this._ctrl(2, 0);                  // no flow control
        await this._ctrl(1, 0x0101);             // DTR on
        await this._ctrl(1, 0x0200);             // RTS off
        await this._ctrl(9, this.latencyMs);     // latency timer
        this.breakOn = false;
        await this._setData();
        await this._ctrl(0, 1);                  // purge RX
        await this._ctrl(0, 2);                  // purge TX
        this.isOpen = true;
        this.running = true;
        this.loop = this._readLoop();
        this.log('info', `FTDI opened via WebUSB, latency timer ${this.latencyMs} ms`);
      }
      if (this.baud !== baud) await this._setBaud(baud);
      this.queue = [];
    }

    async reopen(baud) { await this.open(baud); }

    async _readLoop() {
      while (this.running) {
        let r;
        try {
          r = await this.dev.transferIn(this.epIn, this.packetSize);
        } catch (e) {
          if (this.running) this.log('error', `USB read: ${e.message}`);
          break;
        }
        if (r.status !== 'ok' || !r.data) continue;
        const t = now();
        const u8 = new Uint8Array(r.data.buffer, r.data.byteOffset, r.data.byteLength);
        // split into max-packet chunks, each with 2 status bytes
        for (let off = 0; off < u8.length; off += this.packetSize) {
          const pkt = u8.subarray(off, Math.min(u8.length, off + this.packetSize));
          if (pkt.length < 2) continue;
          const ls = pkt[1];
          if (ls & 0x10) this._emitLine('BreakError', t);
          else if (ls & 0x08) this._emitLine('FramingError', t);
          for (let i = 2; i < pkt.length; i++) {
            if (pkt[i] === 0x00) this._emitLine('zero', t);
            this._push(pkt[i], t);
          }
        }
      }
    }

    _push(b, t) {
      if (this.waiter) { const w = this.waiter; this.waiter = null; clearTimeout(w.timer); w.resolve(b); }
      else this.queue.push({ b, t });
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
      const data = bytes instanceof Uint8Array ? bytes : Uint8Array.from(bytes);
      const r = await this.dev.transferOut(this.epOut, data);
      if (r.status !== 'ok') throw new Error(`USB write failed: ${r.status}`);
    }

    async setBreak(on) {
      on = !!on;
      if (on === this.breakOn) return;
      this.breakOn = on;
      await this._setData();
    }

    async close() {
      if (!this.isOpen) return;
      this.running = false;
      try { this.breakOn = false; await this._setData(); } catch (_) {}
      try { await this.dev.releaseInterface(0); } catch (_) {}
      try { await this.dev.close(); } catch (_) {}
      try { await this.loop; } catch (_) {}
      if (this.waiter) { clearTimeout(this.waiter.timer); this.waiter.resolve(null); this.waiter = null; }
      this.isOpen = false;
      this.baud = 0;
      this.log('info', 'USB device closed');
    }
  }

  const api = { WebUsbFtdiTransport, ftdiDivisor };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.V850UsbFtdi = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
