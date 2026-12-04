/*
 * Fenix 5.2 blink-code table (see docs/fenix52-fault-codes.md for sources).
 */
(function (root) {
  'use strict';

  const FENIX52 = {
    '1-1-1': 'No faults',
    '1-1-2': 'ECU faulty',
    '1-1-3': 'Fuel injectors; from 1994: heated O2 sensor at max enrichment / short-term mixture too lean',
    '1-1-5': 'Injector cylinder 1 signal faulty',
    '1-2-1': 'MAP (manifold absolute pressure) sensor signal absent or faulty',
    '1-2-2': 'Intake air temperature sensor signal absent or faulty',
    '1-2-3': 'Coolant temperature sensor signal absent or faulty',
    '1-2-5': 'Injector cylinder 2 signal faulty',
    '1-3-1': 'Ignition system RPM signal',
    '1-3-2': 'Battery voltage too low / too high',
    '1-3-3': 'Throttle switch signal (idle)',
    '1-3-5': 'Injector cylinder 3 signal faulty',
    '1-4-2': 'ECU faulty',
    '1-4-3': '(Front) knock sensor signal missing or sensor defective',
    '1-4-4': 'Load signal missing or defective',
    '1-4-5': 'Injector cylinder 4 signal faulty',
    '1-5-2': 'Air pump valve signal absent or faulty (some emission variants)',
    '1-5-3': 'Rear heated O2 sensor signal',
    '1-5-4': 'EGR system – leakage or excessive flow',
    '1-5-5': 'Injector cylinder 5 signal faulty',
    '2-1-2': 'Heated O2 sensor signal (front, 1994+) absent or faulty',
    '2-1-3': 'Throttle switch signal (wide open)',
    '2-1-4': 'Ignition RPM sensor signal erratic, absent or faulty',
    '2-2-1': 'Lambda: mixture too rich under part throttle / long-term trim too lean at part load',
    '2-2-2': 'Main relay signal absent or faulty',
    '2-2-3': 'Idle air control valve signal absent or faulty',
    '2-2-4': 'Coolant temperature sensor signal',
    '2-2-5': 'A/C pressure sensor signal absent or faulty',
    '2-3-1': 'Lambda: mixture too lean under part throttle / long-term trim too rich at part load',
    '2-3-2': 'Lambda adaptive control / long-term trim too lean at idle',
    '2-3-3': 'Idle valve closed or intake air leak / long-term idle air trim out of range',
    '2-3-4': 'Throttle switch signal missing',
    '2-4-1': 'EGR malfunction',
    '2-4-5': 'Idle air control valve – closing signal',
    '3-1-1': 'Speedometer (vehicle speed) signal',
    '3-1-2': 'Knock / fuel enrichment signal missing',
    '3-1-4': 'Camshaft position sensor signal missing or defective',
    '3-1-5': 'EVAP emission control system',
    '3-2-1': 'Cold start valve signal missing',
    '3-2-2': 'Air flow meter hot wire',
    '3-2-4': 'Camshaft position sensor signal erratic',
    '3-2-5': 'ECU memory failure',
    '3-3-5': 'TCM (automatic gearbox) request for MIL',
    '4-1-1': 'Throttle switch signal faulty or missing',
    '4-1-3': 'EGR temperature sensor signal incorrect or missing',
    '4-1-4': 'Turbo boost regulation (n/a on 10V)',
    '4-1-6': 'Turbo boost reduction from TCM (n/a on 10V)',
    '4-2-5': 'Temperature warning level 1',
    '4-3-1': 'EGR temperature sensor faulty or missing',
    '4-3-2': 'High temperature warning inside ECU (box)',
    '4-3-3': 'No rear knock sensor signal',
    '4-3-5': 'Front heated O2 sensor – slow response',
    '4-3-6': 'Rear heated O2 sensor compensation',
    '4-4-3': 'Catalytic converter efficiency',
    '4-4-4': 'Acceleration sensor signal',
    '4-5-1': 'Misfire cylinder 1',
    '4-5-2': 'Misfire cylinder 2',
    '4-5-3': 'Misfire cylinder 3',
    '4-5-4': 'Misfire cylinder 4',
    '4-5-5': 'Misfire cylinder 5',
    '5-1-1': 'Adaptive O2 control – leaner mixture at idle (long-term trim too rich at idle)',
    '5-1-2': 'O2 integrator at maximum lean limit',
    '5-1-3': 'High temperature warning inside ECU',
    '5-1-4': 'Engine cooling fan – low speed signal faulty',
    '5-2-1': 'O2 sensor preheating, front',
    '5-2-2': 'O2 sensor preheating, rear',
    '5-3-1': 'Power stage group A',
    '5-3-2': 'Power stage group B',
    '5-3-3': 'Power stage group C',
    '5-3-4': 'Power stage group D',
    '5-3-5': 'TC control valve signal',
    '5-4-1': 'EVAP valve signal',
    '5-4-2': 'Misfire on more than one cylinder',
    '5-4-3': 'Misfire on at least one cylinder',
    '5-4-4': 'Misfire on more than one cylinder – catalyst damaging',
    '5-4-5': 'Misfire on at least one cylinder – catalyst damaging',
    '5-5-1': 'Misfire cylinder 1 – catalyst damaging',
    '5-5-2': 'Misfire cylinder 2 – catalyst damaging',
    '5-5-3': 'Misfire cylinder 3 – catalyst damaging',
    '5-5-4': 'Misfire cylinder 4 – catalyst damaging',
    '5-5-5': 'Misfire cylinder 5 – catalyst damaging',
  };

  function describe(code) {
    return FENIX52[code] || null;
  }

  function digitsOf(n) {
    const s = String(n);
    if (!/^[1-9]{3}$/.test(s)) return null;
    return `${s[0]}-${s[1]}-${s[2]}`;
  }

  /**
   * The mapping Fenix 5.2 serial DTC byte -> blink code is not documented.
   * Offer the plausible encodings that hit a known code; all are guesses.
   */
  function guessFromRecord(rec) {
    const out = [];
    const b0 = rec[0];
    const tryAdd = (how, code) => {
      if (code && FENIX52[code] && !out.some((g) => g.code === code)) out.push({ how, code, text: FENIX52[code] });
    };
    if (b0 !== undefined) {
      tryAdd(`byte ${b0.toString(16).toUpperCase().padStart(2, '0')} as decimal ${b0}`, digitsOf(b0));
      // BCD in two bytes, e.g. 01 43 -> 143
      if (rec.length > 1) {
        const bcd = ((b0 & 0x0F) * 100) + ((rec[1] >> 4) * 10) + (rec[1] & 0x0F);
        if ((b0 >> 4) === 0 && (rec[1] >> 4) <= 9 && (rec[1] & 0x0F) <= 9) tryAdd('first two bytes as BCD', digitsOf(bcd));
      }
      // nibbles: hi=digit1, lo=digit2/3 packed? (0x14 0x3x) – try hi/lo + next hi
      if (rec.length > 1) tryAdd('nibbles of first bytes', digitsOf(`${b0 >> 4}${b0 & 0x0F}${rec[1] >> 4}`));
      // two-byte big-endian decimal
      if (rec.length > 1) tryAdd('first two bytes as 16-bit decimal', digitsOf((b0 << 8) | rec[1]));
    }
    return out;
  }

  const api = { FENIX52, describe, guessFromRecord };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.V850Codes = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
