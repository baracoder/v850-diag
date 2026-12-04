/* UI glue. */
(function () {
  'use strict';
  const { WebSerialTransport } = window.V850Serial;
  const { WebUsbFtdiTransport } = window.V850UsbFtdi;
  const { Kwp71Session, splitDtcRecords, describeIdBlocks, hex, hexs } = window.V850Kwp71;
  const { FlashReader } = window.V850Flash;
  const { FENIX52, describe, guessFromRecord } = window.V850Codes;
  const { SimTransport } = window.V850Sim;

  const $ = (id) => document.getElementById(id);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const num = (id) => Number($(id).value);
  const parseNum = (s) => { s = String(s).trim(); return /^0x/i.test(s) ? parseInt(s, 16) : /^[0-9a-f]+h$/i.test(s) ? parseInt(s, 16) : parseInt(s, 10); };
  const parseList = (s) => String(s).split(/[\s,;]+/).filter(Boolean).map(parseNum).filter((n) => Number.isFinite(n));

  // ---------------------------------------------------------------- log
  const logLines = [];
  const t0 = performance.now();
  function log(kind, msg) {
    const t = ((performance.now() - t0) / 1000).toFixed(3).padStart(8);
    const line = { t, kind, msg };
    logLines.push(line);
    if ((kind === 'tx' || kind === 'rx' || kind === 'sim') && !$('log-bytes').checked) return;
    appendLog(line);
  }
  function appendLog(l) {
    const el = $('log');
    const span = document.createElement('span');
    span.className = l.kind;
    span.textContent = `${l.t} ${l.kind.padEnd(5)} ${l.msg}\n`;
    el.appendChild(span);
    if (el.childNodes.length > 3000) el.removeChild(el.firstChild);
    el.scrollTop = el.scrollHeight;
  }
  $('btn-clear-log').onclick = () => { $('log').textContent = ''; logLines.length = 0; };
  $('log-bytes').onchange = () => {
    $('log').textContent = '';
    for (const l of logLines.slice(-3000)) if ($('log-bytes').checked || !['tx', 'rx', 'sim'].includes(l.kind)) appendLog(l);
  };
  $('btn-dl-log').onclick = () => {
    const text = `${buildReport()}\n\n---- log ----\n` + logLines.map((l) => `${l.t} ${l.kind.padEnd(5)} ${l.msg}`).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
    a.download = `v850-diag-${new Date().toISOString().replace(/[:.]/g, '-')}.txt`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  window.addEventListener('error', (e) => log('error', `${e.message}`));
  window.addEventListener('unhandledrejection', (e) => log('error', `${e.reason && e.reason.message || e.reason}`));

  // ---------------------------------------------------------------- state
  let transport = null;
  let session = null;
  let flash = null;
  let busy = null; // 'kwp' | 'flash' | null
  const results = { kwp: null, flash: null };

  function setStatus(text, cls) {
    const s = $('status');
    s.textContent = text;
    s.className = `pill ${cls || ''}`;
  }
  function setState(id, text, cls) {
    const el = $(id);
    el.textContent = text || '';
    el.className = `state ${cls || ''}`;
  }
  function refreshButtons() {
    const have = !!transport;
    const kwpOn = !!(session && session.connected);
    $('btn-kwp-read').disabled = !have || !!busy || kwpOn;
    $('btn-kwp-again').disabled = !kwpOn || busy === 'flash' || busy === 'kwp';
    $('btn-kwp-stop').disabled = !(kwpOn || busy === 'kwp');
    $('btn-flash-all').disabled = !have || !!busy || kwpOn;
    $('btn-flash-one').disabled = !have || !!busy || kwpOn;
    $('btn-flash-stop').disabled = busy !== 'flash';
    $('btn-mode3').disabled = !have || !!busy || kwpOn;
    $('btn-usb').disabled = !!busy || kwpOn || !('usb' in navigator);
    $('btn-release').hidden = !have;
    $('btn-port').disabled = !!busy || kwpOn;
    $('btn-sim').disabled = !!busy || kwpOn;
    if (!have) setStatus('No adapter');
    else if (kwpOn) setStatus('ECU session active', 'ok');
    else if (busy) setStatus(busy === 'kwp' ? 'Talking to ECU…' : busy === 'mode3' ? 'Component test…' : 'Reading blink codes…', 'busy');
    else setStatus(transport instanceof SimTransport ? 'Simulator ready' : 'Adapter ready', transport instanceof SimTransport ? 'sim' : '');
  }

  // ---------------------------------------------------------------- adapter
  const isAndroid = /Android/i.test(navigator.userAgent);
  if (!('serial' in navigator) && !('usb' in navigator)) $('no-serial').hidden = false;
  if (!('serial' in navigator) || isAndroid) {
    // Android Chrome's Web Serial does not drive FTDI chips: WebUSB is the way there
    $('btn-port').classList.remove('primary');
    $('btn-usb').classList.add('primary');
    $('btn-usb').parentNode.insertBefore($('btn-usb'), $('btn-port'));
    if (!('serial' in navigator)) $('btn-port').hidden = true;
  }

  // keep the phone screen on while something is running
  let wakeLock = null;
  async function keepAwake(on) {
    try {
      if (on && !wakeLock && navigator.wakeLock) {
        wakeLock = await navigator.wakeLock.request('screen');
        wakeLock.addEventListener('release', () => { wakeLock = null; });
      } else if (!on && wakeLock) { await wakeLock.release(); wakeLock = null; }
    } catch (_) { /* not fatal */ }
  }
  setInterval(() => keepAwake(!!busy || !!(session && session.connected)), 1000);

  async function dropTransport() {
    if (session) { try { await session.disconnect(); } catch (_) {} session = null; }
    if (transport) { try { await transport.close(); } catch (_) {} }
    transport = null;
    $('port-name').textContent = '';
  }

  $('btn-port').onclick = async () => {
    try {
      const port = await navigator.serial.requestPort({});
      await dropTransport();
      transport = new WebSerialTransport(port, log);
      const info = port.getInfo();
      const ftdi = info.usbVendorId === 0x0403;
      $('port-name').textContent = `${transport.name}${ftdi ? ' – FTDI' : ''}`;
      log('info', `selected ${transport.name}${ftdi ? ' (FTDI)' : ''}`);
      setState('adapter-state', '');
    } catch (e) {
      if (e.name !== 'NotFoundError') log('error', `port selection: ${e.message}`);
    }
    refreshButtons();
  };

  $('btn-usb').onclick = async () => {
    setState('adapter-state', '');
    let dev = null;
    try {
      dev = await navigator.usb.requestDevice({ filters: [{ vendorId: 0x0403 }] });
      await dropTransport();
      const t = new WebUsbFtdiTransport(dev, log, { latencyMs: Math.min(255, Math.max(1, num('opt-lat') || 2)) });
      await t.open(10400); // open right away so driver problems show up now, not at the car
      transport = t;
      $('port-name').textContent = `${t.name} (WebUSB)`;
      log('info', `selected ${t.name} via WebUSB`);
      setState('adapter-state', 'FTDI opened via WebUSB.', 'ok');
    } catch (e) {
      if (dev && dev.opened) { try { await dev.close(); } catch (_) {} }
      if (e.name !== 'NotFoundError') {
        log('error', `WebUSB: ${e.name}: ${e.message}`);
        let hint = '';
        if (!isAndroid) {
          hint = e.name === 'SecurityError' || /access/i.test(e.message)
            ? ' The browser has no permission for the USB device node (Linux: needs a udev rule).'
            : /claim/i.test(e.message)
              ? ' The OS serial driver (ftdi_sio) owns the chip.'
              : '';
          hint += ' On desktop, use the Web Serial button instead (WebUSB is meant for Android). See docs/volvo850-diagnostic-access.md for testing WebUSB on Linux.';
        }
        setState('adapter-state', `WebUSB could not open the adapter: ${e.name}: ${e.message}.${hint}`, 'bad');
      }
    }
    refreshButtons();
  };

  if ('usb' in navigator) {
    navigator.usb.addEventListener('disconnect', (e) => {
      if (transport && transport.dev === e.device) {
        log('error', 'adapter unplugged');
        if (session) session.connected = false;
        transport = null; session = null; busy = null;
        $('port-name').textContent = '';
        refreshButtons();
      }
    });
  }

  $('btn-sim').onclick = async () => {
    await dropTransport();
    transport = new SimTransport({
      address: parseNum($('sim-addr').value),
      baud: parseNum($('sim-baud').value),
      flashCodes: $('sim-codes').value.split(/[\s,;]+/).filter((c) => /^\d-\d-\d$/.test(c)),
      echo: $('sim-echo').value === '1',
      log,
    });
    $('port-name').textContent = 'Simulated adapter + ECU';
    log('info', 'simulator selected');
    refreshButtons();
  };

  $('btn-release').onclick = async () => { await dropTransport(); refreshButtons(); };

  if ('serial' in navigator) {
    navigator.serial.addEventListener('disconnect', (e) => {
      if (transport && transport.port === e.target) {
        log('error', 'adapter unplugged');
        if (session) session.connected = false;
        transport = null; session = null; busy = null;
        $('port-name').textContent = '';
        refreshButtons();
      }
    });
  }

  document.querySelectorAll('code.copy').forEach((c) => {
    c.title = 'click to copy';
    c.onclick = () => navigator.clipboard && navigator.clipboard.writeText(c.textContent);
  });

  // ---------------------------------------------------------------- KWP71
  function kwpOptions() {
    return {
      echo: $('opt-echo').value,
      kb2ComplementDelayMs: num('opt-kb2'),
      interByteTimeoutMs: num('opt-ibt'),
      keepAliveMs: num('opt-ka'),
    };
  }

  function candidates() {
    const addr = parseNum($('kwp-addr').value);
    const sel = $('kwp-baud').value;
    if (sel !== 'scan') return [{ addr, baud: Number(sel) }];
    const addrs = [...new Set([addr, ...parseList($('opt-addrs').value)])].filter((a) => a >= 0 && a <= 0xFF);
    const bauds = parseList($('opt-bauds').value).filter((b) => b >= 300 && b <= 115200);
    const list = [];
    const last = JSON.parse(localStorage.getItem('v850.lastGood') || 'null');
    if (last) list.push(last);
    for (const a of addrs) for (const b of bauds) if (!list.some((c) => c.addr === a && c.baud === b)) list.push({ addr: a, baud: b });
    return list;
  }

  $('btn-kwp-read').onclick = async () => {
    busy = 'kwp';
    refreshButtons();
    $('kwp-result').innerHTML = '';
    const list = candidates();
    let ok = null;
    let stop = false;
    stopKwpScan = () => { stop = true; };
    for (let i = 0; i < list.length && !stop; i++) {
      const c = list[i];
      for (let attempt = 0; attempt < 2 && !stop; attempt++) {
        setState('kwp-state', `Waking ECU at address ${hex(c.addr)} @ ${c.baud} baud (${i + 1}/${list.length})…`, 'busy');
        log('info', `--- try address ${hex(c.addr)} @ ${c.baud} baud`);
        session = new Kwp71Session(transport, log, kwpOptions());
        session.onDisconnect = (e) => { setState('kwp-state', `Session lost: ${e.message}`, 'bad'); refreshButtons(); };
        try {
          const r = await session.connect(c.addr, c.baud);
          ok = { c, r };
          break;
        } catch (e) {
          log('warn', e.message);
          session = null;
          if (e.code === 'NOSYNC' || e.code === 'BADSYNC' || e.code === 'ECHO') {
            if (e.code === 'ECHO') { setState('kwp-state', e.message, 'bad'); stop = true; }
            break; // next candidate
          }
          // ECU answered but the exchange broke – retry same parameters once
          await sleep(2500);
        }
      }
      if (ok) break;
      if (!stop && i < list.length - 1) await sleep(2500); // let the ECU return to idle
    }
    stopKwpScan = null;
    if (!ok) {
      busy = null;
      if (!stop || $('kwp-state').textContent.startsWith('Waking')) {
        setState('kwp-state', 'No KWP71 answer. Check the pin selector (3), ignition, and the log. Blink codes (2) still work.', 'bad');
      }
      refreshButtons();
      return;
    }
    localStorage.setItem('v850.lastGood', JSON.stringify(ok.c));
    $('kwp-addr').value = `0x${hex(ok.c.addr)}`;
    setState('kwp-state', `Connected: address ${hex(ok.c.addr)} @ ${ok.c.baud} baud, key bytes ${hexs(ok.r.keyBytes)}`, 'ok');
    results.kwp = { addr: ok.c.addr, baud: ok.c.baud, keyBytes: ok.r.keyBytes, ids: describeIdBlocks(ok.r.idBlocks), records: null };
    busy = null;
    refreshButtons();
    await readDtcs();
  };

  let stopKwpScan = null;

  async function readDtcs() {
    if (!session || !session.connected) return;
    busy = 'kwp';
    refreshButtons();
    try {
      const d = await session.readDtcs();
      const records = d.nak ? null : splitDtcRecords(d.bytes, num('opt-rec'));
      results.kwp.records = records;
      results.kwp.nak = d.nak;
      results.kwp.rawBytes = d.bytes;
      log('info', d.nak ? 'ECU refused the DTC request (NAK)' : `DTC payload: ${hexs(d.bytes) || '(empty)'}`);
    } catch (e) {
      setState('kwp-state', `Reading faults failed: ${e.message}`, 'bad');
    }
    busy = null;
    renderKwp();
    renderReport();
    refreshButtons();
  }

  $('btn-kwp-again').onclick = readDtcs;
  $('btn-kwp-stop').onclick = async () => {
    if (stopKwpScan) stopKwpScan();
    if (session) { await session.disconnect(); session = null; }
    setState('kwp-state', 'Disconnected (the ECU drops the session after ~1 s of silence).');
    refreshButtons();
  };

  function renderKwp() {
    const k = results.kwp;
    if (!k) { $('kwp-result').innerHTML = ''; return; }
    let h = '<dl class="kv">';
    h += `<dt>Address / baud</dt><dd>${hex(k.addr)} @ ${k.baud}</dd>`;
    h += `<dt>Key bytes</dt><dd>${hexs(k.keyBytes)}</dd>`;
    k.ids.forEach((b, i) => { h += `<dt>ID block ${i + 1}</dt><dd>${b.ascii ? `"${esc(b.ascii)}"` : esc(b.hex)}</dd>`; });
    h += '</dl>';
    if (k.nak) h += '<div class="badbox">The ECU answered NAK to "read faults" (0x07). Use the blink-code reader instead.</div>';
    else if (k.records && !k.records.length) h += '<div class="okbox"><b>No stored fault codes</b> (ECU sent 00).</div>';
    else if (k.records) {
      h += `<table class="codes"><thead><tr><th>#</th><th>Raw record</th><th>Possible meaning (encoding unconfirmed)</th></tr></thead><tbody>`;
      k.records.forEach((r, i) => {
        const g = guessFromRecord(r);
        const guess = g.length
          ? g.map((x) => `<div><b>${x.code}</b> ${esc(x.text)} <span class="guess">(${esc(x.how)})</span></div>`).join('')
          : '<span class="guess">no match. Note the raw bytes and compare with the blink codes.</span>';
        h += `<tr><td>${i + 1}</td><td><code>${hexs(r)}</code></td><td>${guess}</td></tr>`;
      });
      h += '</tbody></table>';
      h += `<p class="hint" style="margin-top:.6rem">${k.records.length} record(s). Fenix 5.2's serial fault numbering isn't documented publicly, so the
        meanings above are guesses. Read the blink codes (2) too to confirm them.</p>`;
    }
    $('kwp-result').innerHTML = h;
  }

  // ---------------------------------------------------------------- blink codes
  let timelineStart = 0;
  function timelineAdd(t, cls) {
    const tl = $('flash-timeline');
    const span = 40000; // ms visible
    if (!timelineStart || t - timelineStart > span) { tl.innerHTML = ''; timelineStart = t; }
    const d = document.createElement('div');
    d.className = `tick ${cls || ''}`;
    d.style.left = `${((t - timelineStart) / span) * 100}%`;
    tl.appendChild(d);
  }
  let ledTimer = null;
  function ledBlink() {
    const led = $('led');
    led.classList.add('on');
    clearTimeout(ledTimer);
    ledTimer = setTimeout(() => led.classList.remove('on'), 300);
  }

  function flashOptions() {
    return {
      pressMs: num('opt-press'),
      digitGapMs: num('opt-gap'),
      endGapMs: num('opt-end'),
      mergeMs: num('opt-merge'),
    };
  }

  let liveTimer = null;
  function startLive() {
    stopLive();
    liveTimer = setInterval(() => {
      if (!flash) return;
      const fl = window.V850Flash.eventsToFlashes(flash.events, flash.o.mergeMs);
      const digits = window.V850Flash.flashesToDigits(fl, flash.o.digitGapMs);
      const shown = digits.slice(0, 3).map(String);
      while (shown.length < 3) shown.push('_');
      $('flash-live').textContent = fl.length ? shown.join('-') : '–';
    }, 150);
  }
  function stopLive() { clearInterval(liveTimer); liveTimer = null; }

  async function flashBegin() {
    busy = 'flash';
    refreshButtons();
    flash = new FlashReader(transport, log, flashOptions());
    flash.onFlash = (t) => { ledBlink(); timelineAdd(t); log('info', 'flash'); };
    flash.onLevel = (low) => {
      const led = $('led');
      led.classList.toggle('unknown', low === null);
      if (low) ledBlink();
    };
    const mode = await flash.start($('flash-mode').value);
    setState('flash-state', `Detection: ${mode}`, 'busy');
    startLive();
  }
  async function flashEnd() {
    stopLive();
    if (flash) await flash.stop();
    $('led').classList.remove('on', 'unknown');
    busy = null;
    refreshButtons();
  }

  function addFlashResult(r) {
    results.flash = results.flash || [];
    if (r.code) results.flash.push(r.code);
    renderFlash();
    renderReport();
  }
  function renderFlash() {
    const list = results.flash || [];
    if (!list.length) { $('flash-result').innerHTML = ''; return; }
    if (list.length === 1 && list[0] === '1-1-1') {
      $('flash-result').innerHTML = '<div class="okbox"><b>1-1-1</b>: no stored faults.</div>';
      return;
    }
    let h = '<table class="codes"><thead><tr><th>Code</th><th>Meaning</th></tr></thead><tbody>';
    for (const c of list) h += `<tr><td>${c}</td><td>${esc(describe(c) || 'unknown code (re-read to make sure)')}</td></tr>`;
    $('flash-result').innerHTML = h + '</tbody></table>';
  }

  $('btn-flash-all').onclick = async () => {
    results.flash = [];
    renderFlash();
    try {
      await flashBegin();
      const codes = await flash.readAll((r, i) => {
        timelineAdd(performance.now(), 'press');
        if (r.code) {
          setState('flash-state', `Code ${i + 1}: ${r.code}. Pressing again…`, 'busy');
          if (!results.flash.includes(r.code)) addFlashResult(r);
        } else {
          setState('flash-state', `No complete code (${r.reason || 'unclear'}, digits seen: ${r.digits.join(',') || 'none'}).`, 'bad');
        }
      });
      if (codes.length) setState('flash-state', `Done: ${codes.length} code(s).`, 'ok');
    } catch (e) {
      if (e.message !== 'aborted') setState('flash-state', `Error: ${e.message}`, 'bad');
    }
    await flashEnd();
  };

  $('btn-flash-one').onclick = async () => {
    try {
      await flashBegin();
      timelineAdd(performance.now(), 'press');
      setState('flash-state', 'Pressed. Waiting for flashes…', 'busy');
      await flash.press();
      const r = await flash.collectCode();
      if (r.code) {
        setState('flash-state', `Read ${r.code}`, 'ok');
        results.flash = results.flash || [];
        if (!results.flash.includes(r.code)) addFlashResult(r);
      } else {
        setState('flash-state', `No complete code (${r.reason || 'unclear'}, digits: ${r.digits.join(',') || 'none'})`, 'bad');
      }
    } catch (e) {
      if (e.message !== 'aborted') setState('flash-state', `Error: ${e.message}`, 'bad');
    }
    await flashEnd();
  };

  $('btn-flash-stop').onclick = async () => {
    if (flash) flash.abort = true;
    setState('flash-state', 'Stopped.');
  };

  // ---------------------------------------------------------------- mode 3
  $('btn-mode3').onclick = async () => {
    busy = 'mode3';
    refreshButtons();
    flash = new FlashReader(transport, log, flashOptions());
    try {
      await flash.start('passive');
      flash.onPress = (i) => { $('mode3-presses').textContent = `press ${i + 1} / 3`; timelineAdd(performance.now(), 'press'); };
      setState('mode3-state', 'Pressing…', 'busy');
      await flash.actuatorTest({ pressMs: num('opt-m3press'), gapMs: num('opt-m3gap') });
      results.mode3 = { started: new Date() };
      setState('mode3-state', 'Test started. Components should switch on one by one over the next minute. Tick what works below. Switch the ignition off to end.', 'ok');
      renderReport();
    } catch (e) {
      setState('mode3-state', `Error: ${e.message}`, 'bad');
    }
    await flash.stop();
    $('mode3-presses').textContent = '';
    busy = null;
    refreshButtons();
  };
  document.querySelectorAll('#mode3-list input').forEach((c) => { c.onchange = renderReport; });

  // ---------------------------------------------------------------- report
  function buildReport() {
    const L = [];
    L.push('Volvo 850 Fenix 5.2 – fault code read');
    L.push(`Date: ${new Date().toLocaleString()}`);
    const k = results.kwp;
    if (k) {
      L.push('', `Serial (KWP71): address ${hex(k.addr)} @ ${k.baud} baud, key bytes ${hexs(k.keyBytes)}`);
      k.ids.forEach((b, i) => L.push(`  ID ${i + 1}: ${b.ascii ? `"${b.ascii}"` : b.hex}`));
      if (k.nak) L.push('  Fault request refused (NAK).');
      else if (k.records && !k.records.length) L.push('  No stored faults.');
      else if (k.records) k.records.forEach((r, i) => {
        const g = guessFromRecord(r);
        L.push(`  ${i + 1}. raw ${hexs(r)}${g.length ? `  maybe ${g.map((x) => `${x.code} ${x.text}`).join(' / ')}` : ''}`);
      });
    }
    if (results.flash && results.flash.length) {
      L.push('', 'Blink codes:');
      for (const c of results.flash) L.push(`  ${c}  ${describe(c) || '(unknown)'}`);
    }
    const ticked = [...document.querySelectorAll('#mode3-list input')];
    if (results.mode3 || ticked.some((c) => c.checked)) {
      L.push('', 'Component test (mode 3):');
      for (const c of ticked) L.push(`  [${c.checked ? 'x' : ' '}] ${c.dataset.c}${c.checked ? ' works' : ''}`);
    }
    if (!k && !(results.flash && results.flash.length) && !results.mode3) L.push('', 'No codes read yet.');
    return L.join('\n');
  }
  function renderReport() {
    const r = $('report');
    r.textContent = buildReport();
    r.classList.remove('muted');
  }
  $('btn-copy-report').onclick = () => navigator.clipboard && navigator.clipboard.writeText(buildReport());

  // ---------------------------------------------------------------- reference table
  function renderRef() {
    const f = $('ref-filter').value.trim().toLowerCase();
    const rows = Object.entries(FENIX52)
      .filter(([c, t]) => !f || c.includes(f) || t.toLowerCase().includes(f))
      .map(([c, t]) => `<tr><td>${c}</td><td>${esc(t)}</td></tr>`).join('');
    $('ref-table').tBodies[0].innerHTML = rows;
  }
  $('ref-filter').oninput = renderRef;
  renderRef();

  // ---------------------------------------------------------------- persist settings
  const persistIds = ['kwp-addr', 'kwp-baud', 'flash-mode', 'opt-addrs', 'opt-bauds', 'opt-echo', 'opt-kb2', 'opt-ibt', 'opt-ka', 'opt-rec',
    'opt-lat', 'opt-m3press', 'opt-m3gap', 'opt-press', 'opt-gap', 'opt-end', 'opt-merge'];
  try {
    const saved = JSON.parse(localStorage.getItem('v850.settings') || '{}');
    for (const id of persistIds) if (saved[id] !== undefined) $(id).value = saved[id];
  } catch (_) {}
  for (const id of persistIds) $(id).addEventListener('change', () => {
    const s = {};
    for (const i of persistIds) s[i] = $(i).value;
    localStorage.setItem('v850.settings', JSON.stringify(s));
  });
  // clamp the press duration – never anywhere near the 5 s erase threshold
  for (const [id, def] of [['opt-press', 1500], ['opt-m3press', 1200]]) {
    $(id).addEventListener('change', () => { $(id).value = Math.min(2500, Math.max(1000, num(id) || def)); });
  }
  $('opt-m3gap').addEventListener('change', () => { $('opt-m3gap').value = Math.min(2500, Math.max(1100, num('opt-m3gap') || 1500)); });

  window.addEventListener('beforeunload', () => { if (transport) transport.close(); });
  refreshButtons();
  log('info', 'ready');
})();
