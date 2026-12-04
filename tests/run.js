// node tests/run.js  – protocol tests against the simulated ECU (takes ~30 s, real time)
'use strict';
const assert = require('assert');
const path = require('path');
const { Kwp71Session, splitDtcRecords, describeIdBlocks, KwpError } = require(path.join(__dirname, '../js/kwp71.js'));
const { SimTransport } = require(path.join(__dirname, '../js/sim.js'));
const { eventsToFlashes, flashesToDigits, digitsToCode, FlashReader } = require(path.join(__dirname, '../js/flash.js'));
const { guessFromRecord, describe } = require(path.join(__dirname, '../js/codes.js'));

const verbose = process.argv.includes('-v');
const log = (k, m) => { if (verbose) console.log(`  [${k}] ${m}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const tests = [];
const test = (name, fn) => tests.push({ name, fn });

test('flash decoding: 1-2-3 with jittered events', () => {
  // flash starts (ms); each flash produces 1-2 events within 0..300 ms
  const starts = [0, 6000, 7000, 12000, 13000, 14000];
  const ev = [];
  for (const s of starts) { ev.push(s + 3); ev.push(s + 280); }
  const fl = eventsToFlashes(ev, 400);
  assert.deepStrictEqual(fl.length, 6);
  const d = flashesToDigits(fl, 2000);
  assert.deepStrictEqual(d, [1, 2, 3]);
  assert.strictEqual(digitsToCode(d), '1-2-3');
  assert.strictEqual(digitsToCode([1, 2]), null);
});

test('code table + guesses', () => {
  assert.strictEqual(describe('1-2-3'), 'Coolant temperature sensor signal absent or faulty');
  const g = guessFromRecord([0x7B, 0, 0, 0, 0]); // 123 decimal
  assert.ok(g.some((x) => x.code === '1-2-3'));
  assert.deepStrictEqual(splitDtcRecords([0x00], 5), []);
  assert.deepStrictEqual(splitDtcRecords([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 5).length, 2);
});

test('KWP71: connect, ID blocks, read DTCs, keep-alive (echo on)', async () => {
  const sim = new SimTransport({ log });
  const s = new Kwp71Session(sim, log);
  const r = await s.connect(0x10, 12700);
  assert.deepStrictEqual(r.keyBytes, [0xAB, 0x02]);
  assert.strictEqual(r.idBlocks.length, 3);
  assert.strictEqual(describeIdBlocks(r.idBlocks)[0].ascii, '3135931801');
  assert.strictEqual(s.echo, true);
  await sleep(1600); // let some keep-alives run
  assert.ok(s.connected, 'still connected after keep-alives');
  const d = await s.readDtcs();
  assert.strictEqual(d.nak, false);
  const recs = splitDtcRecords(d.bytes, 5);
  assert.deepStrictEqual(recs, [[0x7B, 0x01, 0x00, 0x05, 0x00], [0xE8, 0x00, 0x00, 0x01, 0x00]]);
  const adc = await s.readAdc(3);
  assert.deepStrictEqual(adc, [0x01, 0x03]);
  await s.disconnect();
  await sleep(300);
  assert.strictEqual(sim.session, false, 'ECU dropped the session after silence');
});

test('KWP71: adapter without echo, no DTCs', async () => {
  const sim = new SimTransport({ log, echo: false, dtcRecords: [], baud: 9600 });
  const s = new Kwp71Session(sim, log);
  await s.connect(0x10, 9600);
  assert.strictEqual(s.echo, false);
  const d = await s.readDtcs();
  assert.deepStrictEqual(splitDtcRecords(d.bytes, 5), []);
  await s.disconnect();
});

test('KWP71: wrong baud -> BADSYNC, wrong address -> NOSYNC', async () => {
  const sim = new SimTransport({ log, baud: 12700 });
  const s = new Kwp71Session(sim, log);
  await assert.rejects(s.connect(0x10, 9600), (e) => e instanceof KwpError && e.code === 'BADSYNC');
  await sleep(500);
  await assert.rejects(s.connect(0x11, 12700), (e) => e instanceof KwpError && e.code === 'NOSYNC');
});

test('KWP71: refuses to send clear-DTC', async () => {
  const sim = new SimTransport({ log });
  const s = new Kwp71Session(sim, log);
  await assert.rejects(s._sendBlock(0x05, []), (e) => e.code === 'POLICY');
  await assert.rejects(s._sendBlock(0x02, [1, 2, 3]), (e) => e.code === 'POLICY');
});

test('flash reader against simulator: press -> 1-2-3 (active + passive)', async () => {
  for (const mode of ['active', 'passive']) {
    const sim = new SimTransport({ log, flashCodes: ['1-2-3'], flashOnMs: 200, flashOffMs: 300, digitPauseMs: 1500 });
    const fr = new FlashReader(sim, log, { digitGapMs: 1000, endGapMs: 1800, mergeMs: 150 });
    const m = await fr.start(mode);
    assert.strictEqual(m, mode);
    await fr.press(1200);
    const r = await fr.collectCode();
    await fr.stop();
    assert.strictEqual(r.code, '1-2-3', `${mode}: got ${JSON.stringify(r)}`);
  }
});

test('mode 3 component test: three presses select actuator test, not blink codes', async () => {
  const sim = new SimTransport({ log, actuatorStepMs: 300 });
  const fr = new FlashReader(sim, log);
  await fr.start('passive');
  const flashes = [];
  fr.onFlash = (t) => flashes.push(t);
  await fr.actuatorTest({ pressMs: 1200, gapMs: 1500 });
  await sleep(3000 + 4 * 300 + 300);
  await fr.stop();
  assert.deepStrictEqual(sim.mode3, ['radiator fan', 'injectors', 'idle air control valve', 'EVAP purge valve']);
  assert.strictEqual(flashes.length, 0, 'no blink code output in mode 3');
});

test('press duration is clamped to 1.0..2.5 s', async () => {
  const sim = new SimTransport({ log });
  const fr = new FlashReader(sim, log, { ignoreAfterPressMs: 0 });
  await fr.start('passive');
  const t0 = Date.now(); await fr.press(9000); const d = Date.now() - t0;
  await fr.stop();
  assert.ok(d >= 2450 && d < 2700, `press took ${d} ms`);
});

test('flash reader auto mode picks active when echo works', async () => {
  const sim = new SimTransport({ log });
  const fr = new FlashReader(sim, log);
  assert.strictEqual(await fr.start('auto'), 'active');
  await fr.stop();
  const sim2 = new SimTransport({ log, echo: false });
  const fr2 = new FlashReader(sim2, log);
  assert.strictEqual(await fr2.start('auto'), 'passive');
  await fr2.stop();
});

(async () => {
  let fail = 0;
  for (const t of tests) {
    const t0 = Date.now();
    try {
      await t.fn();
      console.log(`ok   ${t.name} (${Date.now() - t0} ms)`);
    } catch (e) {
      fail++;
      console.log(`FAIL ${t.name}\n     ${e.stack}`);
    }
  }
  console.log(fail ? `${fail} failed` : 'all passed');
  process.exit(fail ? 1 : 0);
})();
