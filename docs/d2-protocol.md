# Volvo D2 / "KWP D3 B0" on the K-line (OBD-II pin 7)

Most electronic units of the '96–'98 850 / S70 / V70 / C70 talk this protocol on the
standard OBD-II K-line (pin 7, ISO 9141-2 physical layer). The '96–'97 850 has a 16-pin OBD
socket. The units include ABS, SRS, COMBI (instrument cluster), AW 50-42 gearbox, ECC,
immobilizer, power seats, alarm and the Motronic 4.4 / MSA 15.7 engine ECUs. The **Fenix 5.2
is not one of them**: it only does blink codes on pin 3.

Sources: freediag `scantool/diag_l2_d2.c` and `diag_l7_d2.c`, jonesrh.info's KWPD3B0 pages,
and the DTC list mirrored at <https://www.stonis-world.com/850_DTC.html>.

## Connection setup

1. Bus idle ≥ 300 ms, **10400 baud** 8N1.
2. Tester sends the **unit address at 5 baud**: 7 data bits plus odd parity, as in ISO 9141.
3. Unit answers `55` (sync), then key bytes **`D3 B0`**.
4. 25–50 ms later the tester sends `~B0` = **`4F`**.
5. Unit answers with its **inverted address** (e.g. `AE` for COMBI `51`). The session is open.

| Address | Unit | Code prefix |
|---|---|---|
| `01` | ABS | ABS |
| `11` | MSA 15.7 (diesel engine) | EFI |
| `18` | 912-D fuel-driven heater | HEA |
| `29` | ECC climate control | ECC |
| `2D` | VGLA alarm | GLA |
| `2E` / `2F` | Power seat left / right | PSL / PSR |
| `41` | Immobilizer | IMM |
| `51` | COMBI instrument cluster | CI |
| `58` | SRS airbags | SRS |
| `6E` | AW 50-42 automatic gearbox | AT |
| `7A` | Motronic 4.4 engine (not on 10V cars) | EFI |

The tester address is `13`.

## Frame format

```
[0x80 + n] [target] [source] [data …] [checksum]
```

* `n` = number of data bytes **+ 1** (so the checksum is counted). This is how freediag and the
  ELM327 `ATSH 83 …` / `ATSH 84 …` headers behave. Example: `84 13 51 EE 01 02 D9`.
* checksum = sum of all previous bytes & 0xFF.
* Positive response service ID = request SID | 0x40 (`AE` → `EE`, `B9` → `F9`, `A1` → `E1`).
* `7F sid code` = negative response. `7E sid 23` = "busy, wait" (the real answer follows).
* Gap between messages ≥ 55 ms (P3). The session times out after ~5 s without traffic, so
  the tester sends `A1` (tester present) every ~2 s. Sending it more often than once per second
  is reported to cause trouble.

## Services used by the app (all read-only)

| Request | Response | Meaning |
|---|---|---|
| `A1` | `E1` | tester present (keep-alive) |
| `B9 F0` | `F9 F0 …` | identification (Volvo part number, ASCII digits) |
| `AE 01` | `EE 01 d1 d2 …` | stored DTCs, one **raw byte** each, max 12 per frame. More frames follow if there are more. `EE 01` alone = no faults |
| `A0` | `E0` | end session |

**Not used, and blocked in the code:** `AF` (clear DTCs), `B0` (I/O control = actuators),
`B2` (routines), memory writes.

## Raw DTC byte → Volvo code

Each unit has its own table, e.g. COMBI `02` → `CI-221` "vehicle speed signal missing".
`js/d2codes.js` is generated from jonesrh's "list of all known interpreted KWPD3B0 DTCs" (via
stonis-world.com). That list's author states there is **no guarantee** the interpretations
are correct. Entries like `??AT-232??` or `IMM-211/IMM-213` are uncertain alternatives.
