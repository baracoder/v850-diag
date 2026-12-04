// node tests/run.js  – protocol tests against the simulated ECU (takes ~30 s, real time)
'use strict';
const assert = require('assert');
const path = require('path');
const { D2Session, ECUS } = require(path.join(__dirname, '../js/d2.js'));
const { D2_DTC } = require(path.join(__dirname, '../js/d2codes.js'));
const { SimTransport } = require(path.join(__dirname, '../js/sim.js'));
const { eventsToFlashes, flashesToDigits, digitsToCode, FlashReader } = require(path.join(__dirname, '../js/flash.js'));
const { describe, UNITS } = require(path.join(__dirname, '../js/codes.js'));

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

test('service worker precaches every asset index.html references', () => {
  const fs = require('fs');
  const root = path.join(__dirname, '..');
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  const refs = [...html.matchAll(/(?:src|href)="([^"#:]+)"/g)].map((m) => m[1]).filter((r) => !r.startsWith('http'));
  const man = JSON.parse(fs.readFileSync(path.join(root, 'manifest.webmanifest'), 'utf8'));
  for (const r of [...refs, ...man.icons.map((i) => i.src)]) {
    assert.ok(sw.includes(`'${r}'`), `sw.js does not precache ${r}`);
    assert.ok(fs.existsSync(path.join(root, r)), `missing file ${r}`);
  }
});

test('code tables', () => {
  assert.strictEqual(describe('1-2-3'), 'Coolant temperature sensor signal absent or faulty');
  assert.strictEqual(describe('1-1-2', 'cruise'), 'Abnormal speed signal');
  assert.ok(UNITS.engine.mode3 && !UNITS.ecc.mode3);
  assert.deepStrictEqual(D2_DTC['51']['02'][0], 'CI-221');
  for (const e of ECUS) assert.ok(e.addr <= 0x7F);
});

test('D2: COMBI – connect, ID, DTCs (echo adapter), polite stop', async () => {
  const sim = new SimTransport({ log });
  const s = new D2Session(sim, log);
  const r = await s.connect(0x51);
  assert.deepStrictEqual(r.keyBytes, [0xD3, 0xB0]);
  assert.strictEqual(s.w.echo, true);
  const id = await s.readId();
  assert.strictEqual(id.ascii, '9148437');
  const d = await s.readDtcs();
  assert.deepStrictEqual(d.raw, [0x02, 0x05]);
  await s.disconnect();
  assert.strictEqual(sim.session, false, 'ECU ended session on A0');
});

test('D2: keep-alive holds the session, busy response skipped, empty DTC list', async () => {
  const sim = new SimTransport({ log, echo: false });
  const s = new D2Session(sim, log, { keepAliveMs: 800 });
  await s.connect(0x6E);
  await sleep(6000); // > ECU's 5 s timeout, only keep-alives keep it open
  assert.ok(s.connected && sim.session, 'still connected');
  const d = await s.readDtcs();
  assert.deepStrictEqual(d.raw, []);
  await s.disconnect();
});

test('D2: more than 12 DTCs arrive in several frames', async () => {
  const many = Array.from({ length: 15 }, (_, i) => i + 1);
  const sim = new SimTransport({ log, d2Units: { 0x58: { dtcs: many } } });
  const s = new D2Session(sim, log);
  await s.connect(0x58);
  const d = await s.readDtcs();
  assert.deepStrictEqual(d.raw, many);
  await s.disconnect();
});

test('D2: absent unit -> NOSYNC; refuses clear-DTC / actuator services', async () => {
  const sim = new SimTransport({ log });
  const s = new D2Session(sim, log);
  await assert.rejects(s.connect(0x2D), (e) => e.code === 'NOSYNC');
  await s.connect(0x01);
  for (const sid of [0xAF, 0xB0, 0xB2]) {
    await assert.rejects(s._request([sid, 0x01]), (e) => e.code === 'POLICY');
  }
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
