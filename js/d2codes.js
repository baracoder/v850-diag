/*
 * Volvo 850/S70 D2 (KWP D3 B0) raw DTC byte -> Volvo code, per ECU address.
 * Generated from jonesrh's "list of all known interpreted KWPD3B0 DTCs"
 * as mirrored at https://www.stonis-world.com/850_DTC.html
 * (original: https://jonesrh.info/volvo850/list_of_all_known_interpreted_KWPD3B0_DTCs_for_850_S70.txt).
 * The author notes there is NO guarantee these interpretations are correct.
 * Codes written as "??AT-232??" or "IMM-211/IMM-213" are uncertain alternatives.
 */
(function (root) {
  'use strict';
  const D2_DTC = {
 "51": {
  "02": [
   "CI-221",
   "Vehicle Speed Signal missing [usually due to bad ABS module solders] [P0500]"
  ],
  "05": [
   "CI-113",
   "Low Fuel / Fuel Level signal interrupted"
  ],
  "01": [
   "CI-222",
   "Vehicle Speed Signal too high"
  ],
  "03": [
   "CI-114",
   "Fuel Level sensor stuck / signal constant for 94 miles"
  ],
  "04": [
   "CI-112",
   "Fuel Level signal short to ground"
  ],
  "06": [
   "CI-121",
   "Engine Coolant Temperature signal faulty [see \"http://www.volvopedia.de/index.php?title=CI-121\", translate to your language, then see \"http://www.volvotips.com/index.php/850-2/volvo-850-s70-v70-c70-service-repair-manual/volvo-850-instrument-panel-service-repair-manual/\"]"
  ],
  "07": [
   "CI-123",
   "48-pulse output Speed Signal short to supply"
  ],
  "08": [
   "CI-143",
   "48-pulse output Speed Signal short to ground"
  ],
  "09": [
   "CI-131",
   "12-pulse output Speed Signal short to supply"
  ],
  "0A": [
   "CI-141",
   "12-pulse output Speed Signal short to ground"
  ],
  "0B": [
   "CI-132",
   "Engine RPM signal missing"
  ],
  "0C": [
   "CI-124",
   "Engine RPM signal faulty"
  ],
  "0D": [
   "CI-211",
   "D+ alternator voltage signal missing (or too low) for >= 10 sec when > 1000 RPM"
  ],
  "0E": [
   "CI-133",
   "Fuel Level Signal To Trip Computer short to supply"
  ],
  "0F": [
   "CI-142",
   "Ambient Temperature signal missing"
  ],
  "10": [
   "CI-231",
   "COMBI microprocessor internal fault"
  ],
  "11": [
   "CI-174",
   "Wide Disparity in Fuel Levels and/or Fuel Consumption signal missing [DTC never seen, Freeze Frame sometimes precedes a Low Fuel situation and occasionally follows a Fillup]"
  ],
  "14": [
   "CI-174??",
   "??Fuel Consumption signal (according to Brick-Diag Free v0.0.6.6)??"
  ],
  "15": [
   "CI-174??",
   "??Fuel Consumption signal (according to Brick-Diag Free v0.0.6.6)??"
  ],
  "16": [
   "CI-174??",
   "??Fuel Consumption signal (according to Brick-Diag Free v0.0.6.6)??"
  ],
  "17": [
   "CI-174??",
   "??Fuel Consumption signal (according to Brick-Diag Free v0.0.6.6)??"
  ],
  "20": [
   "CI-232",
   "COMBI is not yet programmed"
  ]
 },
 "58": {
  "01": [
   "SRS-112",
   "Crash Sensor Module internal fault"
  ],
  "02": [
   "SRS-211",
   "Driver Airbag short circuit (in contact reel and/or in SRS harness to airbag, connectors, or igniter)"
  ],
  "03": [
   "SRS-212",
   "Driver Airbag open circuit (in SRS harness, connector, or airbag)"
  ],
  "04": [
   "SRS-213",
   "Driver Airbag short circuit to ground (in contact reel, airbag, wiring harness, or connectors)"
  ],
  "05": [
   "SRS-214",
   "Driver Airbag short circuit to supply (in contact reel, airbag, wiring harness, or connectors)"
  ],
  "06": [
   "SRS-221",
   "Passenger Airbag short circuit (in SRS harness to airbag, connectors, or igniter)"
  ],
  "07": [
   "SRS-222",
   "Passenger Airbag open circuit (in SRS harness, connector, or airbag)"
  ],
  "08": [
   "SRS-223",
   "Passenger Airbag short circuit to ground (in airbag, wiring harness, or connectors)"
  ],
  "09": [
   "SRS-224",
   "Passenger Airbag short circuit to supply (in airbag, wiring harness, or connectors)"
  ],
  "0A": [
   "SRS-231",
   "Left Seat Belt Tensioner short circuit (in SRS harness to tensioner, connectors, or igniter)"
  ],
  "0B": [
   "SRS-232",
   "Left Seat Belt Tensioner open circuit (in SRS harness, connector, or tensioner)"
  ],
  "0C": [
   "SRS-233",
   "Left Seat Belt Tensioner short circuit to ground (in tensioner, wiring harness, or connectors)"
  ],
  "0D": [
   "SRS-234",
   "Left Seat Belt Tensioner short circuit to supply (in tensioner, wiring harness, or connectors)"
  ],
  "0E": [
   "SRS-241",
   "Right Seat Belt Tensioner short circuit (in SRS harness to tensioner, connectors, or igniter)"
  ],
  "0F": [
   "SRS-242",
   "Right Seat Belt Tensioner open circuit (in SRS harness, connector, or tensioner)"
  ],
  "10": [
   "SRS-243",
   "Right Seat Belt Tensioner short circuit to ground (in tensioner, wiring harness, or connectors)"
  ],
  "11": [
   "SRS-244",
   "Right Seat Belt Tensioner short circuit to supply (in tensioner, wiring harness, or connectors)"
  ],
  "52": [
   "SRS-127",
   "SRS Warning Light short circuit to ground or open circuit [see sections \"FAULT CODE 1-2-7\" and \"SRS WARNING LIGHT WILL NOT COME ON\" in \"air bag restraint system.pdf\" of \"http://www.matthewsvolvosite.com/downloads/Volvo_850.zip\"]"
  ],
  "53": [
   "SRS-128",
   "SRS Warning Light short circuit to supply [see sections \"FAULT CODE 1-2-7\" and \"SRS WARNING LIGHT WILL NOT COME ON\" in \"air bag restraint system.pdf\" of \"http://www.matthewsvolvosite.com/downloads/Volvo_850.zip\"]"
  ],
  "65": [
   "SRS-127",
   "SRS Warning Light short circuit to ground or open circuit [see sections \"FAULT CODE 1-2-7\" and \"SRS WARNING LIGHT WILL NOT COME ON\" in \"air bag restraint system.pdf\" of \"http://www.matthewsvolvosite.com/downloads/Volvo_850.zip\"]"
  ],
  "66": [
   "SRS-128",
   "SRS Warning Light short circuit to supply [see sections \"FAULT CODE 1-2-7\" and \"SRS WARNING LIGHT WILL NOT COME ON\" in \"air bag restraint system.pdf\" of \"http://www.matthewsvolvosite.com/downloads/Volvo_850.zip\"]"
  ],
  "67": [
   "SRS-129",
   "Battery Voltage signal too low"
  ],
  "68": [
   "SRS-213",
   "Driver Airbag signal too low"
  ],
  "69": [
   "SRS-214",
   "Driver Airbag signal too high"
  ],
  "6A": [
   "SRS-233",
   "Left Seat Belt Tensioner signal too low"
  ],
  "6B": [
   "SRS-234",
   "Left Seat Belt Tensioner signal too high"
  ],
  "6C": [
   "SRS-243",
   "Right Seat Belt Tensioner signal too low"
  ],
  "6D": [
   "SRS-244",
   "Right Seat Belt Tensioner signal too high"
  ],
  "6E": [
   "SRS-223",
   "Passenger Airbag signal too low"
  ],
  "6F": [
   "SRS-224",
   "Passenger Airbag signal too high"
  ],
  "70": [
   "SRS-313",
   "Left Rear Seat Belt Tensioner signal too low"
  ],
  "71": [
   "SRS-314",
   "Left Rear Seat Belt Tensioner signal too high"
  ],
  "72": [
   "SRS-323",
   "Right Rear Seat Belt Tensioner signal too low"
  ],
  "73": [
   "SRS-324",
   "Right Rear Seat Belt Tensioner signal too high"
  ],
  "78": [
   "SRS-211",
   "Driver Airbag signal faulty"
  ],
  "79": [
   "SRS-212",
   "Driver Airbag signal missing"
  ],
  "7A": [
   "SRS-231",
   "Left Seat Belt Tensioner signal faulty"
  ],
  "7B": [
   "SRS-232",
   "Left Seat Belt Tensioner signal missing"
  ],
  "7C": [
   "SRS-241",
   "Right Seat Belt Tensioner signal faulty"
  ],
  "7D": [
   "SRS-242",
   "Right Seat Belt Tensioner signal missing"
  ],
  "7E": [
   "SRS-221",
   "Passenger Airbag signal faulty"
  ],
  "7F": [
   "SRS-222",
   "Passenger Airbag signal missing"
  ],
  "80": [
   "SRS-311",
   "Left Rear Seat Belt Tensioner signal faulty"
  ],
  "81": [
   "SRS-312",
   "Left Rear Seat Belt Tensioner signal missing"
  ],
  "82": [
   "SRS-321",
   "Right Rear Seat Belt Tensioner signal faulty"
  ],
  "83": [
   "SRS-322",
   "Right Rear Seat Belt Tensioner signal missing"
  ],
  "88": [
   "SRS-210",
   "Driver Airbag fault"
  ],
  "89": [
   "SRS-230",
   "Left Seat Belt Tensioner fault"
  ],
  "8A": [
   "SRS-240",
   "Right Seat Belt Tensioner fault"
  ],
  "8B": [
   "SRS-220",
   "Passenger Airbag fault"
  ],
  "8C": [
   "SRS-310",
   "Left Rear Seat Belt Tensioner fault"
  ],
  "8D": [
   "SRS-320",
   "Right Rear Seat Belt Tensioner fault"
  ],
  "C7": [
   "SRS-114",
   "Control Module faulty signal"
  ]
 },
 "01": {
  "10": [
   "ABS-311",
   "Left Front Wheel Sensor, open/short [or bad ABS module solders or ignition switch]"
  ],
  "11": [
   "ABS-321",
   "Left Front Wheel Sensor, irregular > 25 mph (ie, interference or excess oscillation > 40 km/h) [or bad ABS module solders or ignition switch]"
  ],
  "12": [
   "ABS-???",
   "??Left Front Wheel Sensor, ?????? [or bad ABS module solders or ignition switch]??"
  ],
  "13": [
   "ABS-211",
   "Left Front Wheel Sensor, wrong wheel speed (ie, signal absent yet circuit intact, or signal absent when moving off) [or bad ABS module solders or ignition switch]"
  ],
  "14": [
   "ABS-221",
   "Left Front Wheel Sensor, ABS control phase too long (ie, signal absent in ABS function, yet circuit intact) [or bad ABS module solders or ignition switch]"
  ],
  "15": [
   "ABS-???",
   "??Left Front Wheel Sensor, ?????? [or bad ABS module solders or ignition switch]??"
  ],
  "20": [
   "ABS-312",
   "Right Front Wheel Sensor, open/short [or bad ABS module solders or ignition switch]"
  ],
  "21": [
   "ABS-322",
   "Right Front Wheel Sensor, irregular > 25 mph (ie, interference or excess oscillation > 40 km/h) [or bad ABS module solders or ignition switch]"
  ],
  "22": [
   "ABS-???",
   "??Right Front Wheel Sensor, ?????? [or bad ABS module solders or ignition switch]??"
  ],
  "23": [
   "ABS-212",
   "Right Front Wheel Sensor, wrong wheel speed (ie, signal absent yet circuit intact, or signal absent when moving off) [or bad ABS module solders or ignition switch]"
  ],
  "24": [
   "ABS-222",
   "Right Front Wheel Sensor, ABS control phase too long (ie, signal absent in ABS function, yet circuit intact) [or bad ABS module solders or ignition switch]"
  ],
  "25": [
   "ABS-???",
   "??Right Front Wheel Sensor, ?????? [or bad ABS module solders or ignition switch]??"
  ],
  "30": [
   "ABS-313",
   "Left Rear Wheel Sensor, open/short [or bad ABS module solders or ignition switch]"
  ],
  "31": [
   "ABS-323",
   "Left Rear Wheel Sensor, irregular > 25 mph (ie, interference or excess oscillation > 40 km/h) [or bad ABS module solders or ignition switch]"
  ],
  "32": [
   "ABS-???",
   "??Left Rear Wheel Sensor, ?????? [or bad ABS module solders or ignition switch]??"
  ],
  "33": [
   "ABS-213",
   "Left Rear Wheel Sensor, wrong wheel speed (ie, signal absent yet circuit intact, or signal absent when moving off) [or bad ABS module solders or ignition switch, or stuck emergency brake]"
  ],
  "34": [
   "ABS-223",
   "Left Rear Wheel Sensor, ABS control phase too long (ie, signal absent in ABS function, yet circuit intact) [or bad ABS module solders or ignition switch]"
  ],
  "35": [
   "ABS-???",
   "??Left Rear Wheel Sensor, ?????? [or bad ABS module solders or ignition switch]??"
  ],
  "40": [
   "ABS-314",
   "Right Rear Wheel Sensor, open/short [or bad ABS module solders or ignition switch]"
  ],
  "41": [
   "ABS-324",
   "Right Rear Wheel Sensor, irregular > 25 mph (ie, interference or excess oscillation > 40 km/h) [or bad ABS module solders or ignition switch]"
  ],
  "42": [
   "ABS-???",
   "??Right Rear Wheel Sensor, ?????? [or bad ABS module solders or ignition switch]??"
  ],
  "43": [
   "ABS-214",
   "Right Rear Wheel Sensor, wrong wheel speed (ie, signal absent yet circuit intact, or signal absent when moving off) [or bad ABS module solders or ignition switch, or stuck emergency brake]"
  ],
  "44": [
   "ABS-224",
   "Right Rear Wheel Sensor, ABS control phase too long (ie, signal absent in ABS function, yet circuit intact) [or bad ABS module solders or ignition switch]"
  ],
  "45": [
   "ABS-???",
   "??Right Rear Wheel Sensor, ?????? [or bad ABS module solders or ignition switch]??"
  ],
  "50": [
   "ABS-411",
   "Left Front Wheel Inlet Valve, circuit open/short [ie, bad wiring, hydraulic modulator, ABS module, or ignition switch]"
  ],
  "51": [
   "ABS-413",
   "Right Front Wheel Inlet Valve, circuit open/short [ie, bad wiring, hydraulic modulator, ABS module, or ignition switch]"
  ],
  "52": [
   "ABS-421",
   "Rear Wheels Inlet Valve, circuit open/short [ie, bad wiring, hydraulic modulator, ABS module, or ignition switch]"
  ],
  "54": [
   "ABS-412",
   "Left Front Wheel Return Valve, circuit open/short [ie, bad wiring, hydraulic modulator, ABS module, or ignition switch]"
  ],
  "55": [
   "ABS-414",
   "Right Front Wheel Return Valve, circuit open/short [ie, bad wiring, hydraulic modulator, ABS module, or ignition switch]"
  ],
  "56": [
   "ABS-422",
   "Rear Wheels Return Valve, circuit open/short [ie, bad wiring, hydraulic modulator, ABS module, or ignition switch]"
  ],
  "60": [
   "ABS-423",
   "TRACS Valve, circuit open/short [ie, bad wiring, hydraulic modulator, ABS module, or ignition switch]"
  ],
  "61": [
   "ABS-424",
   "??TRACS Pressure Switch, circuit open/short [or bad wiring, hydraulic modulator, brake light switch, ABS module, ignition switch, or blown fuse 12 (STOP LAMPS)]??"
  ],
  "64": [
   "ABS-141",
   "Brake Pedal Sensor, short [or bad ABS module solders, wiring, brake pedal sensor, or ignition switch]"
  ],
  "65": [
   "ABS-142",
   "Brake Light/Pedal Switch, open/short or adjustment [or brake light bulb, bad ABS module solders, wiring, or ignition switch]"
  ],
  "66": [
   "ABS-144",
   "TRACS Disengaged to Avoid Front Brake Discs Overheating [or bad ABS module solders or ignition switch]"
  ],
  "67": [
   "ABS-143",
   "??Missing or Faulty Vehicle Speed Signal from ABS module?? [or bad ABS module solders, ABS module memory fault, or otherwise faulty ABS module or ignition switch]"
  ],
  "70": [
   "ABS-443",
   "Pump motor fault [or fuse 9 (ABS PUMP MOTOR), pump power plug not seated properly, bad wiring (eg, insulation that falls off, any short/open), bad ABS module solders, combination relay, hydraulic modulator, ignition switch, or bad ABS module]"
  ],
  "72": [
   "ABS-431",
   "ABS Module, general hardware fault [or bad ABS module solders or ignition switch]"
  ],
  "75": [
   "ABS-432",
   "ABS Module, general interference fault [or bad ABS module solders or ignition switch]"
  ],
  "77": [
   "ABS-433",
   "Battery Voltage, ?too high?"
  ],
  "80": [
   "ABS-441",
   "ABS Microprocessors, redundant calculations mismatch [or fuse 14 (ABS MAIN SUPPLY), bad ABS module solders, wheel sensor wiring close to interference, ignition switch, or bad ABS module]"
  ],
  "81": [
   "ABS-444",
   "??ABS Module, internal valve reference voltage error or no power to hydraulic valves [or bad wiring, bad ABS module solders, combination relay, hydraulic modulator, ignition switch, or bad ABS module]??"
  ],
  "82": [
   "ABS-442",
   "??ABS Module, leakage current or Hydraulic Modulator Pump Pressure, too low [or bad wiring, bad ABS module solders, combination relay, hydraulic modulator, ignition switch, or bad ABS module]??"
  ],
  "83": [
   "ABS-445",
   "??ABS Module, either inlet or return valve circuit fault [or bad wiring, bad ABS module solders, combination relay, hydraulic modulator, ignition switch, or bad ABS module]??"
  ]
 },
 "6E": {
  "13": [
   "AT-???",
   "Has been seen in 1 car when mechanic reported \"bad torque converter lock-up solenoid\" (and errors 666,332), and P0666 existed, so might be \"AT-332 Lock-up solenoid SL, open-circuit Off5\" or otherwise related to lock-up solenoid or its circuit"
  ],
  "17": [
   "AT-???",
   "Has been seen in 1 car with P0120, so might be AT-213, AT-223, or otherwise Throttle Position Sensor related [eg, TPS signal too high/low/erratic, open or short in TPS signal ground or power ground, TPS sensor circuit failure, poor terminal contact, ECM to TCM wiring close to interference, or faulty TCM]"
  ],
  "18": [
   "AT-???",
   "Has been seen in 2 cars with P0120, so might be AT-213, AT-223, or otherwise Throttle Position Sensor related [eg, TPS signal too high/low/erratic, open or short in TPS signal ground or power ground, TPS sensor circuit failure, poor terminal contact, ECM to TCM wiring close to interference, or faulty TCM]"
  ],
  "35": [
   "AT-114",
   "Mode Selector Switch, circuit malfunction [eg, poor terminal contact, open circuit or short circuit to supply, poor TCM connector terminal contact, driving mode selector module, or cluster fault feeding transmission fault light]"
  ],
  "36": [
   "AT-121",
   "Shift Solenoid S1 circuit, short to ground [eg, bad wiring or solenoid, or low/dirty fluid] [P0750]"
  ],
  "37": [
   "AT-122",
   "Shift Solenoid S1 circuit, open in either signal cable or power ground, or short to supply in signal cable  [eg, bad wiring or solenoid, poor terminal contact at TCM connector, bad TCM, or low/dirty fluid] [P0750?]"
  ],
  "38": [
   "AT-123",
   "Line Pressure Solenoid STH circuit, short to supply [eg, bad wiring or TCM, or low/dirty fluid] [P0745]"
  ],
  "39": [
   "AT-124",
   "Mode Selector Switch, faulty or short circuit to ground [eg, \"W\" button depressed > 25 sec, controls sticking, loose parts, bad resistance, bad wiring]"
  ],
  "3A": [
   "AT-131",
   "Line Pressure Solenoid STH circuit, open or short to ground [eg, bad wiring, poor terminal contact, bad TCM, or low/dirty fluid]"
  ],
  "3B": [
   "AT-132",
   "TCM Fault, amplifier STH short circuit [eg, poor terminal contact at TCM connector, open circuit in TCM voltage supply or grounds, bad TCM, or low/dirty fluid] [P0745?]"
  ],
  "3C": [
   "AT-134",
   "Engine Load signal"
  ],
  "3D": [
   "AT-141",
   "Oil Temp Sensor"
  ],
  "3E": [
   "AT-142",
   "Oil Temp Sensor"
  ],
  "3F": [
   "AT-143",
   "Kickdown switch circuit"
  ],
  "40": [
   "AT-213",
   "Throttle Position Sensor signal too high [P0120]"
  ],
  "41": [
   "AT-221",
   "Shift solenoid S2 circuit, short to ground [eg, bad wiring or solenoid, or low/dirty fluid] [P0755]"
  ],
  "42": [
   "AT-222",
   "Shift solenoid S2 circuit, open in either signal cable or power ground, or short to supply in signal cable [eg, bad wiring or solenoid, poor terminal contact at TCM connector, bad TCM, or low/dirty fluid] [P0755]"
  ],
  "43": [
   "AT-223",
   "Throttle Position Sensor signal too low [P0120]"
  ],
  "44": [
   "??AT-232/AT-233",
   "Vehicle Speed Signal (VSS) from (ABS then) COMBI is missing or incorrect [eg, bad ABS module solders, CI-221 or CI-222, bad speedometer, bad wiring between (or poor terminal contact at) speedometer or TCM] [P0500]??"
  ],
  "45": [
   "AT-235",
   "Oil Temperature"
  ],
  "46": [
   "AT-245",
   "Torque Limiting Circuit, open or short [eg, bad wiring between TCM and ECM, bad TCM, poor terminal contact, bad ECM]"
  ],
  "47": [
   "??AT-311/AT-312",
   "Transmission RPM signal missing or incorrect [eg, open or short circuit from bad wiring, bad Transmission RPM sensor, CI-222 (ie, VSS excessively high), poor terminal contact, interference] [P0715]??"
  ],
  "48": [
   "AT-313",
   "Gear position sensor signal faulty / PNP switch fault [P0705?]"
  ],
  "49": [
   "AT-412",
   "Control Module ROM read fault [P0601?]"
  ],
  "4A": [
   "AT-322",
   "Gear 2, incorrect ratio [P0732] / Alternatively, on earlier models: Gear Ratio Info Incorrect [P0730]"
  ],
  "4B": [
   "AT-323",
   "Gear 3, incorrect ratio [P0733] / Alternatively, on earlier models: Lock-Up Slips Or Is Not Engaged"
  ],
  "4C": [
   "AT-324",
   "Gear 4, incorrect ratio [P0734]"
  ],
  "4D": [
   "AT-331",
   "Lock-up solenoid SL circuit, short to supply [P0740]"
  ],
  "4E": [
   "AT-332",
   "Lock-up solenoid SL circuit, open [P0740]"
  ],
  "4F": [
   "AT-333",
   "Lock-up solenoid SL circuit, short to ground [P0740]"
  ],
  "50": [
   "AT-411",
   "Control Module EEPROM write fault [eg, low battery power, bad TCM]"
  ],
  "51": [
   "AT-421",
   "Battery Volts too low"
  ],
  "55": [
   "AT-511",
   "Control Module Communication"
  ],
  "60": [
   "AT-522",
   "Control Module Communication"
  ],
  "61": [
   "AT-523",
   "Control Module Communication"
  ],
  "62": [
   "AT-524",
   "Control Module Communication"
  ],
  "63": [
   "AT-525",
   "Control Module Communication"
  ],
  "64": [
   "AT-526",
   "Control Module Communication"
  ],
  "E0": [
   "AT-527",
   "Control Module Communication"
  ]
 },
 "2E": {
  "01": [
   "PSL-112",
   "Legroom Motor 1 Pot signal too high"
  ],
  "02": [
   "PSL-121",
   "Backrest Motor 2 Pot signal too high"
  ],
  "03": [
   "PSL-122",
   "Seat Rear edge Motor 3 Pot signal too high"
  ],
  "04": [
   "PSL-211",
   "Seat front edge motor 4 Pot signal too high"
  ],
  "05": [
   "PSL-212",
   "Legroom Motor 1 Pot signal too low"
  ],
  "06": [
   "PSL-222",
   "Backrest Motor 2 Pot signal too low"
  ],
  "07": [
   "PSL-223",
   "Seat Rear edge Motor 3 Pot signal too low"
  ],
  "08": [
   "PSL-312",
   "Seat front edge motor 4 Pot signal too low"
  ],
  "09": [
   "PSL-123",
   "(Legroom) Motor 1 Running Even Though Its Button Not Operated"
  ],
  "0A": [
   "PSL-131",
   "Backrest Motor 2 Movement when not permitted"
  ],
  "0B": [
   "PSL-132",
   "Seat Rear edge Motor 3 Movement when not permitted"
  ],
  "0C": [
   "PSL-133",
   "Seat front edge motor 4 Movement when not permitted"
  ],
  "0D": [
   "PSL-143",
   "Legroom Motor 1 Moves in wrong direction"
  ],
  "0E": [
   "PSL-144",
   "Backrest Motor 2 Moves in wrong direction"
  ],
  "0F": [
   "PSL-214",
   "Seat Rear edge Motor 3 Moves in wrong direction"
  ],
  "10": [
   "PSL-224",
   "Seat front edge motor 4 Moves in wrong direction"
  ],
  "11": [
   "PSL-323",
   "Memory 1, Fault in stored memory position"
  ],
  "12": [
   "PSL-322",
   "Memory 2, Fault in stored memory position"
  ],
  "13": [
   "PSL-321",
   "Memory 3, Fault in stored memory position"
  ],
  "14": [
   "PSL-424",
   "Control Panel Not Connected [ignore since always set]"
  ],
  "15": [
   "PSL-421",
   "Fault in Control Module"
  ],
  "16": [
   "PSL-422",
   "Battery Voltage too low"
  ],
  "17": [
   "PSL-423",
   "Control button activated too long"
  ],
  "18": [
   "PSL-411",
   "Legroom motor 1 not calibrated"
  ],
  "19": [
   "PSL-412",
   "Backrest motor 2 not calibrated"
  ],
  "1A": [
   "PSL-413",
   "Seat Rear edge motor 3 not calibrated"
  ],
  "1B": [
   "PSL-414",
   "Seat front edge motor 4 not calibrated"
  ],
  "1C": [
   "PSL-331",
   "Entry Position not stored"
  ],
  "1D": [
   "PSL-332",
   "Original Position not stored"
  ]
 },
 "2F": {
  "01": [
   "PSR-112",
   "Legroom Motor 1 Pot signal too high"
  ],
  "02": [
   "PSR-121",
   "Backrest Motor 2 Pot signal too high"
  ],
  "03": [
   "PSR-122",
   "Seat Rear edge Motor 3 Pot signal too high"
  ],
  "04": [
   "PSR-211",
   "Seat front edge motor 4 Pot signal too high"
  ],
  "05": [
   "PSR-212",
   "Legroom Motor 1 Pot signal too low"
  ],
  "06": [
   "PSR-222",
   "Backrest Motor 2 Pot signal too low"
  ],
  "07": [
   "PSR-223",
   "Seat Rear edge Motor 3 Pot signal too low"
  ],
  "08": [
   "PSR-312",
   "Seat front edge motor 4 Pot signal too low"
  ],
  "09": [
   "PSR-123",
   "(Legroom) Motor 1 Running Even Though Its Button Not Operated"
  ],
  "0A": [
   "PSR-131",
   "Backrest Motor 2 Movement when not permitted"
  ],
  "0B": [
   "PSR-132",
   "Seat Rear edge Motor 3 Movement when not permitted"
  ],
  "0C": [
   "PSR-133",
   "Seat front edge motor 4 Movement when not permitted"
  ],
  "0D": [
   "PSR-143",
   "Legroom Motor 1 Moves in wrong direction"
  ],
  "0E": [
   "PSR-144",
   "Backrest Motor 2 Moves in wrong direction"
  ],
  "0F": [
   "PSR-214",
   "Seat Rear edge Motor 3 Moves in wrong direction"
  ],
  "10": [
   "PSR-224",
   "Seat front edge motor 4 Moves in wrong direction"
  ],
  "11": [
   "PSR-323",
   "Memory 1, Fault in stored memory position"
  ],
  "12": [
   "PSR-322",
   "Memory 2, Fault in stored memory position"
  ],
  "13": [
   "PSR-321",
   "Memory 3, Fault in stored memory position"
  ],
  "14": [
   "PSR-424",
   "Control Panel Not Connected [ignore since always set]"
  ],
  "15": [
   "PSR-421",
   "Fault in Control Module"
  ],
  "16": [
   "PSR-422",
   "Battery Voltage too low"
  ],
  "17": [
   "PSR-423",
   "Control button activated too long"
  ],
  "18": [
   "PSR-411",
   "Legroom motor 1 not calibrated"
  ],
  "19": [
   "PSR-412",
   "Backrest motor 2 not calibrated"
  ],
  "1A": [
   "PSR-413",
   "Seat Rear edge motor 3 not calibrated"
  ],
  "1B": [
   "PSR-414",
   "Seat front edge motor 4 not calibrated"
  ],
  "1C": [
   "PSR-331",
   "Entry Position not stored"
  ],
  "1D": [
   "PSR-332",
   "Original Position not stored"
  ]
 },
 "7A": {
  "0A": [
   "EFI-212",
   "HO2S sensor signal, front"
  ],
  "0C": [
   "EFI-153",
   "HO2S sensor signal, rear [P0136 (faulty), P0137 (low), or P0138 (high)]"
  ],
  "0D": [
   "EFI-521",
   "Front HO2S, preheating"
  ],
  "0E": [
   "EFI-522",
   "Rear HO2S, preheating malfunction [P0141]"
  ],
  "0F": [
   "EFI-435",
   "Front HO2S slow response"
  ],
  "10": [
   "EFI-436",
   "Rear HO2S compensation [P0133] [see 1st 3 items in Bing search for 'P0133 \"EFI-436\"' and 1st 3 items in Google search]"
  ],
  "11": [
   "EFI-425",
   "Rear HO2S, control (or possibly Temperature warning, level 1)"
  ],
  "13": [
   "EFI-343",
   "Fuel Pump Relay"
  ],
  "18": [
   "EFI-211",
   "CO Potentiometer"
  ],
  "1A": [
   "EFI-231",
   "Long term fuel trim, part load [P0171 or P0172] [defective MAF, fuel pressure high/low (P0171/P0172), elbow at intake manifold (hidden underneath coolant thermostat) or elbow at PTC or vacuum leaks (if P0172), see \"http://www.volvopedia.de/index.php?title=EFI-231\", see OTP Volvo 850 DVD, see 7-step checkup in section including \"2-3-1 (Adaptive HO2S Control Lean At Part Load)\" of \"http://www.volvotips.com/index.php/850-2/volvo-850-s70-v70-c70-service-repair-manual/volvo-850-diagnostics-with-codes-obd/\"]"
  ],
  "1B": [
   "EFI-232",
   "Long term fuel trim, idling [P0172 or P0171] [elbow at intake manifold (hidden underneath coolant thermostat) or elbow at PTC or vacuum leaks (if P0172), fuel pressure high/low (P0171/P0172), defective MAF, see \"http://www.volvopedia.de/index.php?title=EFI-232\", see OTP Volvo 850 DVD, see 10-step checkup in section \"2-3-2 (Adaptive HO2S Control Provides Richer Mixture At Idle)\" of \"http://www.volvotips.com/index.php/850-2/volvo-850-s70-v70-c70-service-repair-manual/volvo-850-diagnostics-with-codes-obd/\"]"
  ],
  "1D": [
   "EFI-666",
   "DTC in transmission CM"
  ],
  "28": [
   "EFI-443",
   "TWC efficiency"
  ],
  "31": [
   "EFI-542",
   "Misfire, more than 1 cylinder"
  ],
  "32": [
   "EFI-451",
   "Misfire cylinder 1"
  ],
  "33": [
   "EFI-452",
   "Misfire cylinder 2"
  ],
  "34": [
   "EFI-453",
   "Misfire cylinder 3 [P0303]"
  ],
  "35": [
   "EFI-454",
   "Misfire cylinder 4"
  ],
  "36": [
   "EFI-455",
   "Misfire cylinder 5"
  ],
  "37": [
   "??EFI-445",
   "Misfire cylinder 6??"
  ],
  "39": [
   "EFI-353",
   "Immobilizer"
  ],
  "3D": [
   "EFI-544",
   "Misfire, more than 1 cylinder"
  ],
  "3E": [
   "EFI-543",
   "Misfire exhaust value of at least one cylinder"
  ],
  "3F": [
   "EFI-551",
   "Misfire, cylinder 1"
  ],
  "40": [
   "EFI-552",
   "Misfire, cylinder 2"
  ],
  "41": [
   "EFI-553",
   "Misfire, cylinder 3"
  ],
  "42": [
   "EFI-554",
   "Misfire, cylinder 4"
  ],
  "43": [
   "EFI-555",
   "Misfire, cylinder 5"
  ],
  "44": [
   "EFI-556",
   "Misfire, cylinder 6"
  ],
  "4B": [
   "EFI-545",
   "Misfire, at least 1 cylinder"
  ],
  "4D": [
   "EFI-444",
   "Accelerometer signal [P1307 (low); P1308 (high)] [see OTP 850 DVD, TP-2318201, p149 and p268, for possible sources]"
  ],
  "50": [
   "EFI-442",
   "Pulsed secondary air injection system flow fault [P0410] [see OTP 850 DVD, TP-2308202, p669 and p78 and p316]"
  ],
  "51": [
   "EFI-448",
   "Pulsed secondary air injection system pump flow fault [P0410] [see OTP 850 DVD, TP-2308202, p669 and p78 and p361]"
  ],
  "53": [
   "EFI-446",
   "Pulsed secondary air injection system valve leakage [P0410] [see OTP 850 DVD, TP-2308202, p669 and p78 and p344]"
  ],
  "54": [
   "EFI-445",
   "Pulsed secondary air injection system pump signal [P0410] [see OTP 850 DVD, TP-2318201, p268 and p44]"
  ],
  "55": [
   "EFI-447",
   "Pulsed secondary air injection system solenoid valve signal [P0413 (missing); P0414 (low/high)] [see OTP 850 DVD, TP-2318201, p268 and p44]"
  ],
  "56": [
   "EFI-241",
   "EGR system"
  ],
  "59": [
   "EFI-413",
   "EGR temperature sensor signal"
  ],
  "5D": [
   "EFI-315",
   "Canister purge (CP) valve leakage"
  ],
  "5E": [
   "EFI-611",
   "Fuel Tank system, large leakage [P0455]"
  ],
  "5F": [
   "EFI-614",
   "EVAP canister shut off valve flow fault"
  ],
  "60": [
   "EFI-616",
   "EVAP canister shut off valve signal"
  ],
  "61": [
   "EFI-612",
   "Fuel Tank system, small leakage [P0442] [check fuel cap seated and sealed properly, leaking fuel tank, filler pipe, EVAP canister or its shut-off valve, lines connecting any of those, or bad fuel tank pressure sensor]"
  ],
  "62": [
   "EFI-541",
   "Canister purge (CP) valve signal"
  ],
  "63": [
   "EFI-621",
   "Fuel tank pressure sensor signal"
  ],
  "65": [
   "EFI-112",
   "MFI Control Module (CM) fault"
  ],
  "67": [
   "EFI-112",
   "Memory Fault (ROM) In Engine Control Module (ECM)"
  ],
  "6B": [
   "EFI-132",
   "Battery Voltage"
  ],
  "6D": [
   "EFI-315",
   "Canister purge (CP) valve leakage"
  ],
  "6E": [
   "EFI-131",
   "RPM sensor signal missing"
  ],
  "6F": [
   "EFI-214",
   "RPM sensor signal sporadic faulty"
  ],
  "70": [
   "EFI-314",
   "Camshaft Position sensor (CMP) signal [P0340] [see OTP 850 DVD, TP-2308202, p262 for possible sources]"
  ],
  "73": [
   "EFI-121",
   "Mass Air Flow (MAF) sensor signal"
  ],
  "75": [
   "EFI-411",
   "Throttle Position (TP) sensor signal"
  ],
  "77": [
   "EFI-422",
   "Atmospheric pressure sensor signal"
  ],
  "78": [
   "EFI-311",
   "Engine RPM high for too long while no Vehicle Speed [see \"www.volvopedia.de/index.php?title=EFI-311\"]"
  ],
  "79": [
   "EFI-355",
   "Mass air flow (MAF) sensor, faulty signal"
  ],
  "7A": [
   "EFI-112",
   "Fault in Engine Control Module (ECM) NTC switch"
  ],
  "7B": [
   "EFI-123",
   "Engine Coolant Temperature (ECT) sensor [P0116 (faulty), P0117 (low), P0118 (high), or P0115 (missing)] [see \"http://www.volvopedia.de/index.php?title=EFI-123#Motronic_4.4\"]"
  ],
  "7C": [
   "EFI-251",
   "Ambient Temperature sensor signal [P0111 (sporadic), P0112 (low), or P0113 (high)] [see \"http://www.volvopedia.de/index.php?title=EFI-251#Motronic_4.4\"]"
  ],
  "7F": [
   "EFI-112",
   "Fault in Engine Control Module (ECM) Temperature"
  ],
  "80": [
   "EFI-432",
   "Temperature warning, level 1"
  ],
  "81": [
   "EFI-513",
   "Temperature warning, level 2"
  ],
  "82": [
   "EFI-225",
   "A/C pressure sensor signal"
  ],
  "96": [
   "EFI-115",
   "Injector 1"
  ],
  "97": [
   "EFI-125",
   "Injector 2"
  ],
  "98": [
   "EFI-135",
   "Injector 3"
  ],
  "99": [
   "EFI-145",
   "Injector 4"
  ],
  "9A": [
   "EFI-155",
   "Injector 5"
  ],
  "9B": [
   "EFI-165",
   "Injector 6"
  ],
  "A4": [
   "EFI-335",
   "Request for MIL lighting from TCM [or possibly Comm Failure between Motronic 4.4 ECM and AW 50-42 TCM] [P1618 (High), P1617 (Low/Missing/Faulty)] [check grounds 31/71, 31/32, 31/33; check TCM pin B15 to M44 pin B26 circuit & connections] [see \"www.volvopedia.de/index.php?title=EFI-335\"] [see OTP 850 DVD: TP-2308032, pp275-280; TP-2318201, p43, p269]"
  ],
  "A8": [
   "EFI-223",
   "Idle Air Control (IAC) valve opening signal"
  ],
  "A9": [
   "EFI-245",
   "IAC valve closing signal"
  ],
  "AA": [
   "EFI-233",
   "Adaptive idle air trim"
  ],
  "B4": [
   "EFI-531",
   "Power stage group A"
  ],
  "B5": [
   "EFI-532",
   "Power stage group B"
  ],
  "B6": [
   "EFI-533",
   "Power stage group C"
  ],
  "B7": [
   "EFI-534",
   "Power stage group D"
  ],
  "B8": [
   "??EFI-536",
   "Power stage group E??"
  ],
  "B9": [
   "??EFI-537",
   "Power stage group F??"
  ],
  "D2": [
   "EFI-143",
   "Front knock sensor (KS)"
  ],
  "D3": [
   "EFI-433",
   "Rear knock sensor (KS)"
  ],
  "DE": [
   "EFI-112",
   "Fault in Engine Control Module (ECM) Knock Control"
  ],
  "E1": [
   "EFI-233",
   "Long term idle air trim"
  ],
  "E5": [
   "EFI-416",
   "Boost pressure reduction from TCM"
  ],
  "E6": [
   "EFI-414",
   "Boost pressure regulation"
  ],
  "ED": [
   "EFI-112",
   "Fault in Engine Control Module (ECM) NTC switch"
  ],
  "EE": [
   "EFI-432",
   "Temperature warning, level 1"
  ],
  "EF": [
   "EFI-513",
   "Temperature warning, level 2"
  ],
  "F1": [
   "EFI-154",
   "EGR system leakage"
  ],
  "F4": [
   "EFI-535",
   "Turbocharger (TC) control valve signal"
  ],
  "FD": [
   "EFI-514",
   "Engine coolant fan, low speed"
  ],
  "FE": [
   "EFI-621",
   "Fuel tank pressure sensor signal"
  ]
 },
 "11": {
  "00": [
   "EFI-131",
   "Engine Speed (RPM) signal"
  ],
  "01": [
   "EFI-719",
   "Secondary Engine Speed signal"
  ],
  "02": [
   "EFI-132",
   "Battery Voltage"
  ],
  "03": [
   "EFI-711",
   "Needle Lift sensor signal"
  ],
  "04": [
   "EFI-732",
   "Accelerator Pedal Position sensor signal"
  ],
  "05": [
   "EFI-123",
   "Engine Coolant Temp (ECT) sensor signal"
  ],
  "06": [
   "EFI-122",
   "Intake Air Temp (IAT) sensor signal"
  ],
  "08": [
   "EFI-712",
   "Fuel Temp sensor signal"
  ],
  "09": [
   "EFI-415",
   "Boost Pressure sensor signal"
  ],
  "0A": [
   "EFI-112",
   "Fault in Engine Control Module (ECM) Barometric Pressure signal"
  ],
  "0B": [
   "EFI-121",
   "Mass Air Flow (MAF) sensor signal"
  ],
  "0C": [
   "EFI-743",
   "Cruise Control switch signal"
  ],
  "0D": [
   "EFI-112",
   "Fault in Engine Control Module (ECM) Reference Voltage"
  ],
  "0F": [
   "EFI-112",
   "Fault in Engine Control Module (ECM)"
  ],
  "10": [
   "EFI-311",
   "Engine RPM vs. Vehicle Speed signal discrepancy [see \"www.volvopedia.de/index.php?title=EFI-311\", focusing especially on section \"MSA 15.7\"]"
  ],
  "11": [
   "EFI-235",
   "Exhaust gas recirculation (EGR) controller signal"
  ],
  "12": [
   "EFI-242",
   "Turbocharger Control Valve (TCV) signal"
  ],
  "14": [
   "EFI-515",
   "Engine Coolant Fan, high speed signal"
  ],
  "19": [
   "EFI-713",
   "Injection Advance Control Valve signal"
  ],
  "1A": [
   "EFI-323",
   "CHECK ENGINE light (CEL) / Malfunction indicator lamp (MIL)"
  ],
  "1B": [
   "EFI-721",
   "Glowplug Indicator Light signal"
  ],
  "20": [
   "EFI-714",
   "Fuel Shut-off Valve signal"
  ],
  "21": [
   "EFI-730",
   "Brake Pedal Switch signal"
  ],
  "22": [
   "EFI-731",
   "Clutch Switch signal"
  ],
  "23": [
   "EFI-724",
   "Engine Coolant Heater Relay signal"
  ],
  "24": [
   "EFI-112",
   "Memory Fault (ROM) In Engine Control Module (ECM)"
  ],
  "26": [
   "EFI-514",
   "Engine Coolant Fan, low speed signal"
  ],
  "2A": [
   "EFI-725",
   "Main Relay signal"
  ],
  "2B": [
   "EFI-715",
   "Fuel Regulation"
  ],
  "2D": [
   "EFI-726",
   "Terminal 15-supply to Engine Control Module (ECM)"
  ],
  "2E": [
   "EFI-716",
   "Fuel Quantity Actuator signal"
  ],
  "2F": [
   "EFI-718",
   "Ignition Timing Control"
  ],
  "30": [
   "EFI-335",
   "Request for MIL lighting from TCM [or possibly Comm Failure between MSA 15.7 ECM and AW 50-42 TCM] [see OTP 850 DVD]"
  ],
  "31": [
   "EFI-353",
   "Comm Failure with Immobilizer"
  ],
  "32": [
   "EFI-742",
   "Comm Failure between MSA 15.7 ECM and AW 50-42 TCM [or possibly Request for MIL lighting from TCM] [see OTP 850 DVD]"
  ],
  "33": [
   "EFI-225",
   "A/C Pressure sensor signal"
  ],
  "34": [
   "EFI-717",
   "Fuel Quantity Regulator Position sensor signal"
  ],
  "36": [
   "EFI-732",
   "Accelerator pedal position sensor signal"
  ],
  "FE": [
   "EFI-131",
   "Engine Speed (RPM) signal"
  ]
 },
 "41": {
  "01": [
   "IMM-112",
   "Internal EEPROM memory fault"
  ],
  "02": [
   "IMM-211/IMM-213",
   "Comm fault with engine ECU"
  ],
  "03": [
   "IMM-212/IMM-233",
   "No Contact with Antenna"
  ],
  "04": [
   "IMM-221/IMM-234",
   "No Response from Key Transponder"
  ],
  "05": [
   "IMM-222/IMM-235",
   "Key Code not in memory"
  ],
  "06": [
   "IMM-223",
   "Comm fault from Transponder to IMMO Control Module"
  ],
  "07": [
   "IMM-336",
   "Control circuit to VGLA, fault in VGLA or LED circuit (P600)"
  ],
  "30": [
   "IMM-334/IMM-331",
   "Control circuit to Indicator Lamp, fault in circuit"
  ],
  "31": [
   "IMM-335/IMM-332",
   "Starter Motor Control circuit, fault in circuit"
  ],
  "32": [
   "IMM-324",
   "VERLOG code missing"
  ],
  "33": [
   "IMM-325/IMM-323",
   "Comm fault with coded starter module (CSM)"
  ],
  "34": [
   "IMM-121",
   "PIN programming failed"
  ],
  "35": [
   "IMM-225",
   "Key Code verification failed"
  ],
  "36": [
   "IMM-132",
   "No Key Codes in EEPROM"
  ],
  "37": [
   "IMM-122",
   "New replacement Immobilizer not yet programmed"
  ],
  "38": [
   "IMM-999",
   "?EEPROM error?"
  ],
  "51": [
   "IMM-311",
   "Comms with engine ECU, short to supply in comm link 2 or 4"
  ],
  "52": [
   "IMM-312",
   "Comms with engine ECU, short to ground in comm link 2 or 4"
  ],
  "53": [
   "IMM-214",
   "Comms from engine ECU, wrong MIN code (ie, Immobilizer is programmed for a different engine ECU)"
  ],
  "54": [
   "IMM-321",
   "Initiating signal from ECM, missing"
  ],
  "55": [
   "IMM-326",
   "Reply signal from engine control module"
  ],
  "F7": [
   "IMM-333",
   "Control circuit to VGLA, fault in VGLA or LED circuit"
  ],
  "F8": [
   "IMM-336",
   "Control circuit to VGLA, fault in VGLA or LED circuit (P600)"
  ]
 },
 "29": {
  "35": [
   "ECC-412",
   "Driver's (or passenger's) side interior temperature sensor inlet fan shorted to earth (or signal too low) [see \"ac heater system auto.pdf\"]"
  ],
  "36": [
   "ECC-413",
   "Driver's (or passenger's) side interior temperature sensor inlet fan, no control voltage (or signal too high) [see \"ac heater system auto.pdf\"]"
  ],
  "37": [
   "ECC-414",
   "Driver's (or passenger's) side interior temperature sensor inlet fan seized (or open/short circuit or faulty signal) [carefully clean out any lint from temp sensor fan(s)]"
  ],
  "38": [
   "ECC-411",
   "Blower fan seized or drawing excess current [or blower fan obstruction, or power stage surge protector problem (ECC-419)]"
  ]
 }
};
  const api = { D2_DTC };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.V850D2Codes = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
