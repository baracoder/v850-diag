# Documentation

| File | Content |
|---|---|
| [kwp71-protocol.md](kwp71-protocol.md) | KWP71 protocol: 5-baud init, key bytes, block format, block titles, timing |
| [fenix52-fault-codes.md](fenix52-fault-codes.md) | Fenix 5.2 blink-code table, manual reading procedure, how codes get cleared |
| [volvo850-diagnostic-access.md](volvo850-diagnostic-access.md) | Where the ECU line is (socket A2 / OBD pin 3), dongle notes, FTDI latency |
| [Volvo Motronic 4.3 (PDF)](http://www.paerl.it/volvo/Volvo%20Motronic%204.3.pdf) | Dilemma (2011): Motronic 4.3 ECU description. p. 20 has the KWP71 wake-up (`0x10` @ 5 baud → `55 AB 02` @ 12700, reply `FD`) |
| [TroubleshootingWithCodes-NonTurbo.pdf](https://www.volvoclub.org.uk/tech/service/850/TroubleshootingWithCodes-NonTurbo.pdf) | 1995 850 non-turbo self-diagnostics (LH3.2/EZ129K): procedure, clearing, diag unit "A" checks |
| `reference/freediag/` | GPL source from [freediag](https://github.com/fenugrec/freediag) (commit `619d96c`): working KWP71 application layer and the KW1281 link layer used for KWP71 |

## Sources

* jonesrh – Volvo 850 Diagnostic Links (pin list, Brick-Diag / KWP71Diag notes):
  <https://jonesrh.info/volvo850/volvo_850_diag_links.html>
* freediag (Adam Goldman's KWP71 work for Volvo 850): <https://github.com/fenugrec/freediag>
  – `scantool/diag_l7_kwp71.c`, `scantool/diag_l2_vag.c`, `scantool/scantool_850.c`
* Dilemma – Volvo Motronic 4.3: <http://www.paerl.it/volvo/Volvo%20Motronic%204.3.pdf>
* Fenix 5.2 blink-code table: <http://vpcuk.org/threads/215.html>,
  <https://www.oocities.org/ozbrick850/computercodesvolvo.html>
* Volvo Club UK – 850 troubleshooting with codes (non-turbo):
  <https://www.volvoclub.org.uk/tech/service/850/TroubleshootingWithCodes-NonTurbo.pdf>

## What's not known publicly

* **The exact Fenix 5.2 KWP71 address and baud rate.** Brick-Diag (closed source, lost) knew
  them. The sibling M4.3 on the same pin uses `0x10` @ 12700 baud. M4.4-old uses `0x10` @ 9600.
  The app scans these.
* **The mapping of Fenix 5.2 serial DTC bytes to blink codes.** The app shows raw bytes, and
  the blink-code reader gives a cross-check on the same car.
