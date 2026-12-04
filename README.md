# v850-diag – Volvo 850 Fenix 5.2 blink-code reader & component test (Web Serial / WebUSB)

A single static web page for the **Fenix 5.2** engine ECU (Volvo 850 2.5 10V, B5252S),
using a USB **KKL / FTDI K-line dongle** from a laptop (Web Serial) or an **Android phone**
(WebUSB, built-in FTDI driver). It never clears codes or writes to the ECU: every emulated
button press is capped at 2.5 s (erasing needs > 5 s), and the serial code refuses the
clear/write commands.

| Mode | How |
|---|---|
| **2 Blink codes (mode 1)** | Holds the line low for 1.5 s (= the diagnostic box button), decodes the ECU's flashes into 3-digit codes, presses again until the list wraps. |
| **3 Component test (mode 3)** | Three presses of 1.2 s, 1.5 s apart. The ECU then runs radiator fan, injectors, IAC valve and EVAP purge valve in turn. Tick what you hear/feel. Ignition off ends it. |
| *Experimental: serial KWP71* | 5-baud wake-up + KWP71 "read DTCs". Probably not supported by Fenix 5.2. Kept for Motronic 4.3 and similar. |

## Use

1. Open the page:
   * **Android phone:** Chrome → the GitHub Pages URL (https needed). Dongle via USB-OTG
     adapter → **Select adapter (WebUSB / Android)**.
   * **Desktop Chrome / Edge:** double-click `index.html`, or serve it, or use GitHub Pages →
     **Select adapter (Web Serial)**.
   * GitHub Pages: push the repo and enable Pages for the branch root (`.nojekyll` is included).
2. Dongle pin selector → **3**. Connect to OBD pin 3 ('96–'97) or diagnostic unit A socket **A2**
   ('93–'95).
3. Ignition **on** (II), engine off.
4. Select the adapter (FT232R).
5. *Read all blink codes*. Then, if you want, cycle the ignition and run the *Component test*.
   Finish with *Copy report* / *Download log*.

**Use simulator** runs everything against a built-in fake ECU, so you can try the UI without a car.

## Layout

```
index.html          UI
css/style.css
js/serial.js        Web Serial transport (byte queue, break control, line-low events)
js/usbftdi.js       WebUSB FTDI driver (Android), same interface
js/kwp71.js         KWP71 client (read-only; refuses titles other than read/ACK)
js/flash.js         blink-code reader (button emulation, flash decoding)
js/codes.js         Fenix 5.2 code table
js/sim.js           simulated adapter + ECU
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
