# Documentation

| File | Content |
|---|---|
| [kwp71-protocol.md](kwp71-protocol.md) | KWP71 (Bosch, Motronic 4.3 etc.) notes from the first research round. It turned out the Fenix 5.2 doesn't use it, and the app no longer implements it |
| [fenix52-fault-codes.md](fenix52-fault-codes.md) | Fenix 5.2 blink-code table, manual reading procedure, how codes get cleared |
| [d2-protocol.md](d2-protocol.md) | Volvo D2 / KWP D3 B0 on pin 7: init, frames, services, DTC decoding (ABS, SRS, COMBI, …) |
| [volvo850-diagnostic-access.md](volvo850-diagnostic-access.md) | Where the ECU line is (socket A2 / OBD pin 3), dongle notes, FTDI latency |
| [Volvo Motronic 4.3 (PDF)](http://www.paerl.it/volvo/Volvo%20Motronic%204.3.pdf) | Dilemma (2011): Motronic 4.3 ECU description. p. 20 has the KWP71 wake-up (`0x10` @ 5 baud → `55 AB 02` @ 12700, reply `FD`) |
| [TroubleshootingWithCodes-NonTurbo.pdf](https://www.volvoclub.org.uk/tech/service/850/TroubleshootingWithCodes-NonTurbo.pdf) | 1995 850 non-turbo self-diagnostics (LH3.2/EZ129K): procedure, clearing, diag unit "A" checks |
| `reference/freediag/` | GPL source from [freediag](https://github.com/fenugrec/freediag) (commit `619d96c`): working KWP71 application layer and the KW1281 link layer used for KWP71 |

## Sources

* Volvo 850 D2 DTC list (stonis-world mirror of jonesrh's list) and ECC / cruise blink codes:
  <https://www.stonis-world.com/850_DTC.html>

* jonesrh – Volvo 850 Diagnostic Links (pin list, Brick-Diag / KWP71Diag notes):
  <https://jonesrh.info/volvo850/volvo_850_diag_links.html>
* freediag (Adam Goldman's KWP71 work for Volvo 850): <https://github.com/fenugrec/freediag>
  – `scantool/diag_l7_kwp71.c`, `scantool/diag_l2_vag.c`, `scantool/scantool_850.c`
* Dilemma – Volvo Motronic 4.3: <http://www.paerl.it/volvo/Volvo%20Motronic%204.3.pdf>
* Fenix 5.2 blink-code table: <http://vpcuk.org/threads/215.html>,
  <https://www.oocities.org/ozbrick850/computercodesvolvo.html>
* Volvo Club UK – 850 troubleshooting with codes (non-turbo):
  <https://www.volvoclub.org.uk/tech/service/850/TroubleshootingWithCodes-NonTurbo.pdf>

## Open questions

* The D2 raw-byte → Volvo-code tables are community interpretations without guarantee.
* ECC and cruise-control blink codes are read like the engine's. Whether those units need a
  different press length hasn't been checked.
