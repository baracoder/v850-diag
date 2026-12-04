# Fenix 5.2 (Volvo 850 2.5 10V, B5252S) – fault codes

Fenix 5.2 is the combined fuel + ignition ECU fitted to the 10-valve non-turbo 850.
Codes are 3-digit "blink codes". Each digit is a series of LED flashes, and the digits are
separated by a ~3 s pause.

Source: compilation posted on vpcuk.org (2004) and the "ozbrick850" page (oocities). Both
note that the table merges several sources and errs on the side of too much information.
The Volvo/Mitchell non-turbo PDF (linked in `README.md`) covers LH3.2 and EZ129K, *not* Fenix, but
describes the same procedure.

| Code | Meaning (probable cause) |
|---|---|
| 1-1-1 | No faults |
| 1-1-2 | ECU faulty |
| 1-1-3 | Fuel injectors; from 1994: heated O2 sensor at max enrichment / short-term mixture too lean |
| 1-1-5 | Injector cyl. 1 signal faulty |
| 1-2-1 | MAP (manifold absolute pressure) sensor signal absent or faulty |
| 1-2-2 | Intake air temperature sensor signal absent or faulty |
| 1-2-3 | Coolant temperature sensor signal absent or faulty |
| 1-2-5 | Injector cyl. 2 signal faulty |
| 1-3-1 | Ignition system RPM signal |
| 1-3-2 | Battery voltage too low/high |
| 1-3-3 | Throttle switch signal (idle) |
| 1-3-5 | Injector cyl. 3 signal faulty |
| 1-4-2 | ECU faulty |
| 1-4-3 | (Front) knock sensor signal missing or sensor defective |
| 1-4-4 | Load signal missing or defective |
| 1-4-5 | Injector cyl. 4 signal faulty |
| 1-5-2 | Air pump valve signal absent or faulty (some emission variants) |
| 1-5-3 | Rear heated O2 sensor signal |
| 1-5-4 | EGR system – leakage or excessive flow |
| 1-5-5 | Injector cyl. 5 signal faulty |
| 2-1-2 | Heated O2 sensor signal (front, '94+) absent or faulty |
| 2-1-3 | Throttle switch signal (wide open) |
| 2-1-4 | Ignition RPM sensor signal erratic, absent or faulty |
| 2-2-1 | Lambda: mixture too rich under part throttle / long-term trim too lean at part load |
| 2-2-2 | Main relay signal absent or faulty |
| 2-2-3 | Idle air control valve signal absent or faulty |
| 2-2-4 | Coolant temperature sensor signal |
| 2-2-5 | A/C pressure sensor signal absent or faulty |
| 2-3-1 | Lambda: mixture too lean under part throttle / long-term trim too rich at part load |
| 2-3-2 | Lambda adaptive control / long-term trim too lean at idle |
| 2-3-3 | Idle valve closed or intake air leak / long-term idle air trim out of range |
| 2-3-4 | Throttle switch signal missing |
| 2-4-1 | EGR malfunction |
| 2-4-5 | Idle air control valve – closing signal |
| 3-1-1 | Speedometer (vehicle speed) signal |
| 3-1-2 | Knock / fuel enrichment signal missing |
| 3-1-4 | Camshaft position sensor signal missing or defective |
| 3-1-5 | EVAP emission control system |
| 3-2-1 | Cold start valve signal missing |
| 3-2-2 | Air flow meter hot wire |
| 3-2-4 | Camshaft position sensor signal erratic |
| 3-2-5 | ECU memory failure |
| 3-3-5 | TCM (automatic gearbox) request for MIL |
| 4-1-1 | Throttle switch signal faulty or missing |
| 4-1-3 | EGR temperature sensor signal incorrect or missing |
| 4-1-4 | Turbo boost regulation (n/a on 10V) |
| 4-1-6 | Turbo boost reduction from TCM (n/a on 10V) |
| 4-2-5 | Temperature warning level 1 |
| 4-3-1 | EGR temperature sensor faulty or missing |
| 4-3-2 | High temperature warning inside ECU (box) |
| 4-3-3 | No rear knock sensor signal |
| 4-3-5 | Front heated O2 sensor – slow response |
| 4-3-6 | Rear heated O2 sensor compensation |
| 4-4-3 | Catalytic converter efficiency |
| 4-4-4 | Acceleration sensor signal |
| 4-5-1 … 4-5-5 | Misfire cylinder 1 … 5 |
| 5-1-1 | Adaptive O2 control – leaner mixture at idle (long-term trim too rich at idle) |
| 5-1-2 | O2 integrator at maximum lean limit |
| 5-1-3 | High temperature warning inside ECU |
| 5-1-4 | Engine cooling fan – low speed signal faulty |
| 5-2-1 | O2 sensor preheating, front |
| 5-2-2 | O2 sensor preheating, rear |
| 5-3-1 … 5-3-4 | Power stage group A … D |
| 5-3-5 | TC control valve signal |
| 5-4-1 | EVAP valve signal |
| 5-4-2 | Misfire on more than one cylinder |
| 5-4-3 | Misfire on at least one cylinder |
| 5-4-4 | Misfire on more than one cylinder – catalyst damaging |
| 5-4-5 | Misfire on at least one cylinder – catalyst damaging |
| 5-5-1 … 5-5-5 | Misfire cylinder 1 … 5 – catalyst damaging |

## Reading codes manually (blink codes)

1. Ignition **off**. Plug the diagnostic unit's flying lead into **socket A2** (pre-'96 cars).
   On '96+ cars, use an OBD blink-code tool on OBD **pin 3**.
2. Ignition **on** (position II, engine off).
3. Press the button **once for 1–3 s**.
4. The LED flashes the first code. Count flashes, then wait ~3 s for each digit.
5. Press again for the next code. Up to 13 codes can be stored. Once the first code
   reappears, you've seen them all. `1-1-1` = no faults.

## Test mode 3 – component activation

Source: Volvo Maintenance FAQ "Engine and OBD Diagnostic Codes" (LH2.4/Motronic 1.8). The
850's diagnostic unit A works the same way. The procedure was confirmed by the user for Fenix 5.2.

1. Ignition **on** (II), engine **off**. Lead in **A2** (or OBD pin 3).
2. Press the button **three times, ~1 s each**, waiting **between 1 and 3 s** before each
   following press. (One press = mode 1 fault codes, two = mode 2 sensor test, three = mode 3.)
3. The ECU switches the components on **one after another**: radiator fan (low/high, if
   controlled by the ECU), fuel injectors, idle air control valve, carbon canister / EVAP purge
   valve. Older systems also run the cold start valve, radio suppression relay and fuel pump.
4. **No code is flashed.** Listen and feel each component (injectors: stethoscope or finger on
   the fuel rail; IAC: buzz; fan: obviously).
5. **Switch the ignition off** to leave the test.

## ⚠ Clearing (what *not* to do when inspecting a car)

Codes can only be erased after all of them have been read at least once. Erasing takes
**two long presses (> 5 s each)**: hold > 5 s, release, the LED lights after ~3 s, hold > 5 s
again, and the LED goes out. The web app caps every press at 2.5 s and never sends the
KWP71 "clear DTC" (`0x05`) block.

**Buying tip:** a seller may have cleared the codes shortly before the viewing. An ECU
showing `1-1-1` together with a lit "Check Engine" lamp, or adaptive values that are
suspiciously "fresh", is worth asking about. Ideally, drive the car first (warm engine, some load),
then read the codes.
