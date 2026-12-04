# Volvo 850 – where the engine ECU's diagnostic line is

## 1993–1995 (no OBD-II socket): diagnostic unit "A"

* Two boxes ("A" and "B") sit under the hood, in front of the right strut tower. Each has an LED,
  a push button, a flying lead and 6 numbered sockets.
* Socket **A2** = fuel injection. On a Fenix 5.2 car this is the whole engine ECU (fuel +
  ignition in one ECU). LH3.2 cars also use **A6** for the separate EZ129K ignition ECU.
* The socket carries ~10 V when the ignition is on (pull-up). The button grounds it, and the ECU
  pulls it low to flash the LED.
* To use the KKL/FTDI dongle here, connect the dongle's K-line to the A2 signal (the same wire
  the flying lead connects to when it's plugged into A2). Also connect the dongle's ground to
  chassis ground and its +12 V to battery +.

## 1996–1997 (OBD-II socket under the dash)

| OBD pin | Function on the 850 |
|---|---|
| 1 | (EZ116K on 900/S90) |
| **3** | **Engine ECU – Motronic 4.3 or Fenix 5.2** (also LH2.4 on 900) |
| 4, 5 | ground |
| 6 | Climate control (ECC) |
| 7 | ISO 9141-2 K-line (OBD-II, D2/KWPD3B0 ECUs: ABS, SRS, COMBI, AW50-42, M4.4 …) |
| 13 | Cruise control |
| 16 | +12 V battery |

(Source: jonesrh.info DIP-switch extension cable list.) Generic OBD-II scan tools and ELM327
adapters **cannot** talk to the Fenix 5.2, because it is not on pin 7 and does not speak ISO 9141-2.
Vol-FCR reportedly doesn't recognise it either.

## The dongle used with this project

* FTDI **FT232R** (USB `0403:6001`), a KKL-style K-line interface.
* It has a **pin selector** for the data pin. For the Fenix 5.2 on a '96–'97 car, select **pin 3**.
* KKL interfaces echo every transmitted byte. The app handles that automatically.

## Android (phone instead of a laptop)

Chrome on Android has **WebUSB** but its Web Serial cannot drive FTDI chips (only CDC-ACM,
and only on very new Android). The app therefore contains a small FTDI driver on top of WebUSB
(`js/usbftdi.js`): it sets baud rate, break (= button press), DTR/RTS and the **latency timer**
directly via FTDI vendor requests, and reads the line-status bits (break / framing error) that
the chip reports in every USB packet.

* Needs a USB-OTG adapter (USB-C/micro-USB → USB-A) and Chrome for Android.
* The page must be served over **https** (e.g. GitHub Pages); `file://` doesn't work there.
* The KKL side of the dongle is powered by the car (OBD pin 16 / battery +). The phone only
  powers the FTDI chip.
* On desktop Linux/Windows, WebUSB normally can't open the chip. Use the Web Serial button there.

### Testing the WebUSB driver on desktop Linux (optional dry run)

Two things block WebUSB on Linux: the USB device node is root-only, and the `ftdi_sio` kernel
driver has claimed the chip. To exercise the Android code path on the desktop, temporarily
lift both. Bus/device numbers and the interface name come from `lsusb` /
`ls /sys/bus/usb/drivers/ftdi_sio/`:

```sh
sudo chmod a+rw /dev/bus/usb/003/004                          # bus 003 device 004 = the FT232R
echo -n 3-2:1.0 | sudo tee /sys/bus/usb/drivers/ftdi_sio/unbind  # detach the serial driver
# ... test with the WebUSB button, then give it back:
echo -n 3-2:1.0 | sudo tee /sys/bus/usb/drivers/ftdi_sio/bind    # (or just replug the dongle)
```

Both changes are undone by replugging the dongle.

## FTDI latency timer (important for KWP71)

Only matters for the serial KWP71 mode. Blink codes are slow (flashes of ~0.5 s) and work with
the default 16 ms. With WebUSB the app sets the latency itself (default 2 ms).

KWP71 expects each byte to be answered with its complement within ~50 ms. FTDI chips buffer
received bytes for up to **16 ms** by default. That usually still works, but setting the
latency to 1 ms gives a much better margin:

* Linux: `echo 1 | sudo tee /sys/bus/usb-serial/devices/ttyUSB0/latency_timer`
  (resets when the dongle is replugged)
* Windows: Device Manager → Ports → USB Serial Port → Properties → Port Settings → Advanced →
  **Latency Timer (msec) = 1**
* macOS: the Apple FTDI driver doesn't expose it. Use a different OS if serial mode is unreliable.

## Linux permissions

Chrome needs read/write access to `/dev/ttyUSB0`, which means the user must be in the
`dialout` (or `uucp` on Arch) group.
