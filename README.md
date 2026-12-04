# v850-diag – Volvo 850 diagnostics in the browser (Web Serial / WebUSB, offline PWA)

**App: <https://baracoder.github.io/v850-diag/>** (installable, works offline)

A static web app for reading fault codes on a Volvo 850 with a USB **KKL / FTDI K-line
dongle** (with a pin selector), from a laptop (Web Serial) or an **Android phone** (WebUSB,
built-in FTDI driver). It never clears codes or writes to the ECUs: every emulated button
press is capped at 2.5 s (erasing needs > 5 s), and the D2 code refuses the clear and actuator
services.

| Section | Pin | How |
|---|---|---|
| **2 Blink codes (mode 1)** | 3 engine (Fenix 5.2), 6 climate, 13 cruise | Holds the line low for 1.5 s (= the diagnostic box button), decodes the flashes into 3-digit codes, presses again until the list wraps. |
| **3 Component test (mode 3)** | 3 | Three presses of 1.2 s, 1.5 s apart. The engine ECU then runs radiator fan, injectors, IAC valve and EVAP purge valve in turn. Tick what you hear/feel. Ignition off ends it. |
| **4 D2 units** | 7 | Volvo D2 / KWP D3 B0 at 10400 baud: wakes ABS, SRS, COMBI, gearbox, ECC, immobilizer, seats… one by one, reads ID and stored DTCs, decodes them ([docs/d2-protocol.md](docs/d2-protocol.md)). |

## Use

1. Open the page:
   * **Android phone:** Chrome → the GitHub Pages URL → menu → *Install app* (or the
     *Install app* button). It then works without network. Dongle via USB-OTG adapter →
     **Select adapter (WebUSB / Android)**.
   * **Desktop Chrome / Edge:** double-click `index.html`, or serve it, or use GitHub Pages →
     **Select adapter (Web Serial)**.
   * GitHub Pages: push the repo and enable Pages for the branch root (`.nojekyll` is included).
2. Dongle pin selector: **3** engine blink codes / component test, **6** climate, **13** cruise,
   **7** D2 units. Pre-'96 cars: engine = diagnostic unit A socket **A2**. They have no D2 units.
3. Ignition **on** (II), engine off.
4. Select the adapter (FT232R).
5. *Read all blink codes*. Then, if you want, cycle the ignition and run the *Component test*.
   Switch to pin 7 and *Read selected units*. Finish with *Copy report* / *Download log*.

**Use simulator** runs everything against a built-in fake ECU, so you can try the UI without a car.

## Layout

```
index.html          UI
css/style.css
sw.js, manifest.webmanifest, icons/   offline support (PWA)
js/kline.js         5-baud init, echo handling, hex helpers
js/serial.js        Web Serial transport (byte queue, break control, line-low events)
js/usbftdi.js       WebUSB FTDI driver (Android), same interface
js/d2.js            D2 / KWP D3 B0 client (read-only allow-list)
js/d2codes.js       raw D2 DTC -> Volvo code tables (generated from the stonis/jonesrh list)
js/flash.js         blink-code reader (button emulation, flash decoding)
js/codes.js         blink-code tables: Fenix 5.2, ECC, cruise control
js/sim.js           simulated adapter + car (blink codes, mode 3, D2 units)
js/app.js           UI glue
tests/run.js        node tests against the simulator  (npm test)
docs/               protocol notes, code tables, original PDFs, freediag reference source
```

## Tips for the inspection

* If the codes come back as `1-1-1` but the Check Engine lamp was on, or the seller "just
  had it serviced", the codes may have been cleared recently.
* Do a dry run at home: open the page on the phone, plug in the dongle, select it. The log
  should say "FTDI opened via WebUSB". (Without the car the K-line has no 12 V, so nothing else
  will respond. That's expected.)
