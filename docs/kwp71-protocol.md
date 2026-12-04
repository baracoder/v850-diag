# KWP71 – protocol notes (paraphrased)

> **Status:** kept for reference only. The Fenix 5.2 in the 850 10V turned out to support only
> blink codes, and the app no longer contains a KWP71 client (see git history). The serial
> protocol on the 850's pin 7 is D2, described in [d2-protocol.md](d2-protocol.md).

KWP71 ("Keyword Protocol 71") is the Bosch K-line protocol used by early-90s ECUs. Volvo
calls this kind of link "non-standardised serial communication". The 850's Fenix 5.2,
Motronic 4.3 and LH3.2/EZ129K use it, as do the 960's Motronic 1.8 and the early Motronic 4.4
("m44old" in freediag). VAG's **KW1281** is a close relative with tighter timing. freediag
drives KWP71 ECUs through its KW1281 link layer.

These notes are compiled from:

* freediag `scantool/diag_l7_kwp71.c` and `diag_l2_vag.[ch]` (copies in `reference/freediag/`)
* Dilemma's *Volvo Motronic 4.3* document (linked in `README.md`)
* jonesrh.info "Volvo 850 Diagnostic Links"

Anything marked **(unverified for Fenix 5.2)** comes from a sibling ECU (M4.3 / M4.4) and
has not been confirmed on a Fenix 5.2.

---

## 1. Physical layer

* Single-wire, open-collector **K-line**, pulled up to battery voltage. A "KKL" / VAG-COM
  style USB cable (FTDI FT232R + comparator / L9637) converts it to TTL UART.
* Because the line is shared, **every byte the tester sends is echoed back** to its own RX.
  The echo has to be discarded.
* On the 850 the engine ECU's line is **not** the OBD-II K-line (pin 7):
  * '96–'97 cars with the OBD-II socket: engine ECU (Fenix 5.2 / Motronic 4.3) is on **OBD pin 3**.
    Ground is pin 4/5 and +12 V is pin 16. A pin-selector cable (the "DIP-switch extension
    cable" from jonesrh.info) routes the cable's K input to pin 3.
  * '93–'95 cars with the under-hood diagnostic unit "A": the same line appears in **socket A2**.
    Fenix 5.2 handles both fuel and ignition, so A2 is the only socket you need.
* The same wire is used for **blink codes**. The diagnostic box's button grounds the line, and
  the ECU pulls it low to flash the LED. See `volvo850-diagnostic-access.md`.

## 2. Wake-up (5-baud slow init)

1. The bus must be idle (high) for at least ~300 ms (freediag `T_R0`).
2. The tester sends the **ECU address at 5 baud**: start bit (low, 200 ms), 7 data bits
   LSB-first, odd parity bit, stop bit (high, 200 ms). That is 2 s in total. A normal UART
   can't do 5 baud, so the line is bit-banged with the UART's *break* signal (break on = line low).
3. 80–210 ms after the stop bit, the ECU answers **at its own baud rate** with:
   * `0x55` – sync byte (lets a smart tester measure the baud rate)
   * `KB1` `KB2` – key bytes. For KWP71 Bosch ECUs these are **`AB 02`**. freediag rejects an
     M4.4old connection whose key bytes aren't `AB 02`.
4. 25–50 ms later the tester sends **`~KB2`** (bitwise complement, i.e. `0xFD` for `0x02`).
5. If the complement is wrong or late, the ECU waits ~230 ms and repeats the `0x55`. If it is
   right, the ECU starts sending its **identification blocks** (see §4).

Known address / baud combinations:

| ECU | Address (5-baud) | Baud after init | Source |
|---|---|---|---|
| Motronic 4.3 (850 T5, pin 3) | `0x10` | **12700** | Dilemma M4.3 doc; freediag comment |
| Motronic 4.4 "old protocol" | `0x10` | **9600** | freediag `scantool_850.c` |
| Motronic 1.8 (960) | `0x15` | 4800 | freediag comment |
| **Fenix 5.2** (850 10V, pin 3) | **unknown – probably `0x10`** | **unknown – 12700 or 9600 likely** | (unverified) |

No public source gives the Fenix 5.2 address or baud rate. Brick-Diag Free could read it but
is closed source and no longer available. The web app therefore has an *auto-scan* that tries
address × baud combinations. When the sync byte `0x55` arrives cleanly, that combination is
correct.

## 3. Byte-level handshake

KWP71 (like KW1281) is a **ping-pong** protocol at the byte level:

* For **every byte of a block except the last one (`0x03`)**, the receiver replies with the
  **bitwise complement** of that byte (`~b & 0xFF`).
* The sender waits for the complement before sending the next byte. A wrong or missing complement
  (timeout ~55 ms) means the sender aborts and restarts the block.
* Timing from freediag (KW1281 values, KWP71 is said to be slower / more tolerant):
  * between a byte and its complement: 1–50 ms (`T_R6`, `T_R7`)
  * timeout waiting for a byte inside a block: 55 ms (`T_R8`)
  * gap between blocks: 1 ms min, ~1000 ms typical, 1100 ms max (`T_RB`). If nobody talks for
    longer than that, **the ECU drops the session**, so the tester must keep it alive.

## 4. Block format

```
 [LEN] [CNT] [TITLE] [DATA ...] [0x03]
```

| field | meaning |
|---|---|
| `LEN` | number of bytes that follow LEN (CNT + TITLE + DATA + 0x03) → `data_len = LEN - 3` |
| `CNT` | block counter. Increments by one with every block, from either side |
| `TITLE` | block type / command |
| `DATA` | 0..n bytes |
| `0x03` | block end (ETX), **not complemented** |

The two sides take turns sending blocks. After the ECU sends a block, the tester must send a
block. If the tester has nothing to say it sends an **ACK block** (title `0x09`, no data). That
is also the keep-alive.

A multi-block answer works like this: the ECU sends block 1, tester ACKs, ECU sends block 2,
tester ACKs, …, and the ECU sends **ACK** when it's done. Now it's the tester's turn to send
a request.

### After wake-up

The ECU starts by sending several identification blocks (for M4.4: 4 blocks). The first
block is 10 ASCII digits, the Volvo order number. The third block holds 7 digits that freediag
prints as "Hardware ID: P0xxxxxxx". The tester ACKs each one until the ECU sends an ACK.

## 5. Block titles (from freediag `diag_l7_kwp71.c`)

Names follow KWP2000 naming, but the formats are KWP71-specific. Not every ECU supports every title.

| Title | Direction | Name | Request data | Response |
|---|---|---|---|---|
| `0x01` | T→E | read RAM | `count, addrHi, addrLo` | `0xFE` + bytes |
| `0x02` | T→E | write RAM | – | – **(never used by this app)** |
| `0x03` | T→E | read ROM | `count, addrHi, addrLo` | `0xFD` + bytes |
| `0x05` | T→E | **clear DTCs** | – | `0x09` **(never used by this app)** |
| `0x06` | T→E | end session | – | – |
| `0x07` | T→E | **read DTCs** | – | `0xFC` + DTC bytes (possibly several blocks) |
| `0x08` | T→E | read ADC channel | `channel` | `0xFB` + 2 bytes |
| `0x09` | both | ACK / keep-alive | – | – |
| `0x0A` | both | NAK | – | – |

### DTC response (`0xFC`)

* `data = [0x00]` (a single zero byte) means **no stored DTCs**.
* Otherwise freediag's experiments with M4.4 found **5 bytes per DTC**, with the first byte
  being the fault code number. The other 4 bytes are probably status / counters / environmental
  data. More than 2 DTCs → the ECU sends more `0xFC` blocks.
* For M4.4 the first byte maps to a Volvo 3-digit blink code through a per-ECU lookup table.
  That mapping is **not known for Fenix 5.2**. The web app shows the raw bytes and checks whether
  they decode as a blink code. Use the blink-code mode to cross-check.

## 6. Example session (M4.3/M4.4-style, hex)

```
T: <5 baud 0x10>
E: 55 AB 02              (at 12700 or 9600 baud)
T: FD                    (~KB2)
E: 0D 01 F6 33 31 33 35 39 33 31 38 30 31 03   (ID block, ASCII "3135931801"; tester sends a complement after each byte except 03)
T: 03 02 09 03           (ACK)
E: ... more ID blocks, each ACKed ...
E: 03 0A 09 03           (ECU ACK: tester's turn)
T: 03 0B 07 03           (read DTCs)
E: 08 0C FC 12 00 00 00 00 03  (one DTC record)
T: 03 0D 09 03           (ACK)
E: 03 0E 09 03           (done)
T: 03 0F 09 03 ...       (keep-alive every ~0.5 s)
```

(The ID block title `0xF6` and the byte values above are illustrative.)
