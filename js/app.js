/* UI glue. */
(function () {
  'use strict';
  const { hex, hexs } = window.V850KLine;
  const { WebSerialTransport } = window.V850Serial;
  const { WebUsbFtdiTransport } = window.V850UsbFtdi;
  const { D2Session, ECUS } = window.V850D2;
  const { D2_DTC } = window.V850D2Codes;
  const { FlashReader } = window.V850Flash;
  const { UNITS, describe } = window.V850Codes;
  const { SimTransport } = window.V850Sim;

  const $ = (id) => document.getElementById(id);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const num = (id) => Number($(id).value);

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
  let session = null;   // D2Session while a unit is open
  let flash = null;
  let busy = null;      // 'flash' | 'mode3' | 'd2' | null
  let d2Stop = false;
  const results = { flash: {}, mode3: null, d2: [] };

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
    const idle = have && !busy;
    $('btn-flash-all').disabled = !idle;
    $('btn-flash-one').disabled = !idle;
    $('btn-flash-stop').disabled = busy !== 'flash';
    $('btn-mode3').disabled = !idle;
    $('btn-d2-scan').disabled = !idle;
    $('btn-d2-stop').disabled = busy !== 'd2';
    $('btn-usb').disabled = !!busy || !('usb' in navigator);
    $('btn-port').disabled = !!busy;
    $('btn-sim').disabled = !!busy;
    $('btn-release').hidden = !have;
    if (!have) setStatus('No adapter');
    else if (busy) setStatus({ d2: 'Reading D2 units…', mode3: 'Component test…', flash: 'Reading blink codes…' }[busy], 'busy');
    else setStatus(transport instanceof SimTransport ? 'Simulator ready' : 'Adapter ready', transport instanceof SimTransport ? 'sim' : 'ok');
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
      if (on && !wakeLock && navigator.wakeLock && document.visibilityState === 'visible') {
        wakeLock = await navigator.wakeLock.request('screen');
        wakeLock.addEventListener('release', () => { wakeLock = null; });
      } else if (!on && wakeLock) { await wakeLock.release(); wakeLock = null; }
    } catch (_) { /* not fatal */ }
  }
  setInterval(() => keepAwake(!!busy), 1000);

  async function dropTransport() {
    if (session) { try { await session.disconnect(); } catch (_) {} session = null; }
    if (transport) { try { await transport.close(); } catch (_) {} }
    transport = null;
    $('port-name').textContent = '';
  }
  function lostAdapter() {
    log('error', 'adapter unplugged');
    d2Stop = true;
    if (flash) flash.abort = true;
    if (session) session.connected = false;
    transport = null; session = null; busy = null;
    $('port-name').textContent = '';
    setState('adapter-state', 'Adapter unplugged.', 'bad');
    refreshButtons();
  }

  $('btn-port').onclick = async () => {
    try {
      const port = await navigator.serial.requestPort({});
      await dropTransport();
      transport = new WebSerialTransport(port, log);
      const ftdi = port.getInfo().usbVendorId === 0x0403;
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
            : /claim/i.test(e.message) ? ' The OS serial driver (ftdi_sio) owns the chip.' : '';
          hint += ' On desktop, use the Web Serial button instead (WebUSB is meant for Android).';
        }
        setState('adapter-state', `WebUSB could not open the adapter: ${e.name}: ${e.message}.${hint}`, 'bad');
      }
    }
    refreshButtons();
  };

  if ('usb' in navigator) {
    navigator.usb.addEventListener('disconnect', (e) => { if (transport && transport.dev === e.device) lostAdapter(); });
  }
  if ('serial' in navigator) {
    navigator.serial.addEventListener('disconnect', (e) => { if (transport && transport.port === e.target) lostAdapter(); });
  }

  $('btn-sim').onclick = async () => {
    await dropTransport();
    transport = new SimTransport({
      flashCodes: $('sim-codes').value.split(/[\s,;]+/).filter((c) => /^\d-\d-\d$/.test(c)),
      echo: $('sim-echo').value === '1',
      log,
    });
    $('port-name').textContent = 'Simulated adapter + car';
    log('info', 'simulator selected');
    setState('adapter-state', '');
    refreshButtons();
  };

  $('btn-release').onclick = async () => { await dropTransport(); refreshButtons(); };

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
    return { pressMs: num('opt-press'), digitGapMs: num('opt-gap'), endGapMs: num('opt-end'), mergeMs: num('opt-merge') };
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
    flash.onFlash = (t) => { ledBlink(); timelineAdd(t); };
    flash.onLevel = (low) => {
      $('led').classList.toggle('unknown', low === null);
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

  const curUnit = () => $('flash-unit').value;
  function addFlashCode(unit, code) {
    const list = results.flash[unit] = results.flash[unit] || [];
    if (!list.includes(code)) list.push(code);
    renderFlash();
    renderReport();
  }
  function renderFlash() {
    const unit = curUnit();
    const list = results.flash[unit] || [];
    if (!list.length) { $('flash-result').innerHTML = ''; return; }
    if (list.length === 1 && list[0] === '1-1-1') {
      $('flash-result').innerHTML = `<div class="okbox"><b>1-1-1</b>: no stored faults (${esc(UNITS[unit].name)}).</div>`;
      return;
    }
    let h = '<table class="codes"><thead><tr><th>Code</th><th>Meaning</th></tr></thead><tbody>';
    for (const c of list) h += `<tr><td>${c}</td><td>${esc(describe(c, unit) || 'unknown code (re-read to make sure)')}</td></tr>`;
    $('flash-result').innerHTML = h + '</tbody></table>';
  }
  $('flash-unit').onchange = () => { renderFlash(); setState('flash-state', `Set the pin selector to ${UNITS[curUnit()].pins}.`); };

  $('btn-flash-all').onclick = async () => {
    const unit = curUnit();
    results.flash[unit] = [];
    renderFlash();
    try {
      await flashBegin();
      const codes = await flash.readAll((r, i) => {
        timelineAdd(performance.now(), 'press');
        if (r.code) {
          setState('flash-state', `Code ${i + 1}: ${r.code}. Pressing again…`, 'busy');
          addFlashCode(unit, r.code);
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
    const unit = curUnit();
    try {
      await flashBegin();
      timelineAdd(performance.now(), 'press');
      setState('flash-state', 'Pressed. Waiting for flashes…', 'busy');
      await flash.press();
      const r = await flash.collectCode();
      if (r.code) { setState('flash-state', `Read ${r.code}`, 'ok'); addFlashCode(unit, r.code); }
      else setState('flash-state', `No complete code (${r.reason || 'unclear'}, digits: ${r.digits.join(',') || 'none'})`, 'bad');
    } catch (e) {
      if (e.message !== 'aborted') setState('flash-state', `Error: ${e.message}`, 'bad');
    }
    await flashEnd();
  };

  $('btn-flash-stop').onclick = () => { if (flash) flash.abort = true; setState('flash-state', 'Stopped.'); };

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

  // ---------------------------------------------------------------- D2 units
  const D2_DEFAULT_OFF = new Set(['m44', 'msa', 'add']); // not on a petrol 10V
  function renderUnitPicker() {
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem('v850.d2units') || 'null'); } catch (_) {}
    $('d2-units').innerHTML = ECUS.map((e) => {
      const on = saved ? saved.includes(e.id) : !D2_DEFAULT_OFF.has(e.id);
      return `<label><input type="checkbox" data-id="${e.id}" ${on ? 'checked' : ''}> ${esc(e.name)} <span class="muted">${hex(e.addr)}</span></label>`;
    }).join('');
    const save = () => localStorage.setItem('v850.d2units', JSON.stringify([...document.querySelectorAll('#d2-units input:checked')].map((c) => c.dataset.id)));
    document.querySelectorAll('#d2-units input').forEach((c) => { c.onchange = save; });
    $('btn-d2-all').onclick = () => { document.querySelectorAll('#d2-units input').forEach((c) => { c.checked = true; }); save(); };
    $('btn-d2-none').onclick = () => { document.querySelectorAll('#d2-units input').forEach((c) => { c.checked = false; }); save(); };
  }
  renderUnitPicker();

  function decodeD2(ecu, raw) {
    const t = D2_DTC[hex(ecu.addr)] || {};
    const e = t[hex(raw)];
    return e ? { code: e[0], text: e[1] } : { code: `${ecu.mn}-???`, text: `unknown DTC ${hex(raw)}` };
  }

  $('btn-d2-scan').onclick = async () => {
    const sel = ECUS.filter((e) => document.querySelector(`#d2-units input[data-id="${e.id}"]`).checked);
    if (!sel.length) { setState('d2-state', 'Select at least one unit.', 'bad'); return; }
    busy = 'd2';
    d2Stop = false;
    let fatal = false;
    results.d2 = [];
    renderD2();
    refreshButtons();
    const opts = { echo: $('opt-echo').value, keepAliveMs: num('opt-ka'), responseTimeoutMs: num('opt-rt') };
    for (let i = 0; i < sel.length && !d2Stop; i++) {
      const ecu = sel[i];
      setState('d2-state', `${i + 1}/${sel.length}: waking ${ecu.name}…`, 'busy');
      log('info', `--- D2 unit ${hex(ecu.addr)} ${ecu.name}`);
      const r = { ecu, id: null, dtcs: null, error: null, absent: false };
      session = new D2Session(transport, log, opts);
      try {
        await session.connect(ecu.addr);
        try { r.id = await session.readId(); } catch (e) { log('warn', `ID: ${e.message}`); if (!session.connected) throw e; }
        const d = await session.readDtcs();
        if (d.negative !== null) r.error = `unit refused the request (7F ${hex(d.negative)})`;
        else r.dtcs = d.raw.map((b) => Object.assign({ raw: b }, decodeD2(ecu, b)));
        await session.disconnect();
      } catch (e) {
        if (e.code === 'NOSYNC') r.absent = true;
        else r.error = e.message;
        if (e.code === 'ECHO') { d2Stop = true; fatal = true; setState('d2-state', `${e.message} Stopping.`, 'bad'); }
        try { await session.disconnect(); } catch (_) {}
      }
      session = null;
      results.d2.push(r);
      renderD2();
      renderReport();
    }
    const answered = results.d2.filter((r) => !r.absent).length;
    if (!fatal) {
      setState('d2-state', d2Stop ? 'Stopped.'
        : answered ? `Done. ${answered} of ${results.d2.length} unit(s) answered.`
          : 'No unit answered. Is the pin selector on 7 and the ignition on? (Pre-\'96 cars have no D2 units.)', answered ? 'ok' : 'bad');
    }
    busy = null;
    refreshButtons();
  };
  $('btn-d2-stop').onclick = () => { d2Stop = true; setState('d2-state', 'Stopping after the current unit…', 'busy'); };

  function renderD2() {
    if (!results.d2.length) { $('d2-result').innerHTML = ''; return; }
    let h = '<table class="codes"><thead><tr><th>Unit</th><th>Result</th></tr></thead><tbody>';
    for (const r of results.d2) {
      let res;
      if (r.absent) res = '<span class="muted">no answer (not fitted?)</span>';
      else if (r.error) res = `<span class="bad">${esc(r.error)}</span>`;
      else if (!r.dtcs.length) res = '<span class="ok">no stored faults</span>';
      else res = r.dtcs.map((d) => `<div><b>${esc(d.code)}</b> ${esc(d.text)} <span class="guess">(raw ${hex(d.raw)})</span></div>`).join('');
      const id = r.id ? `<div class="guess">ID ${esc(r.id.ascii || r.id.hex)}</div>` : '';
      h += `<tr><td class="unitcell">${esc(r.ecu.name)}<div class="guess">${hex(r.ecu.addr)}</div>${id}</td><td>${res}</td></tr>`;
    }
    $('d2-result').innerHTML = h + '</tbody></table>';
  }

  // ---------------------------------------------------------------- report
  function buildReport() {
    const L = [];
    L.push('Volvo 850 diagnostics report');
    L.push(`Date: ${new Date().toLocaleString()}`);
    let any = false;
    for (const [unit, codes] of Object.entries(results.flash)) {
      if (!codes.length) continue;
      any = true;
      L.push('', `Blink codes, ${UNITS[unit].name}:`);
      for (const c of codes) L.push(`  ${c}  ${describe(c, unit) || '(unknown)'}`);
    }
    const ticked = [...document.querySelectorAll('#mode3-list input')];
    if (results.mode3 || ticked.some((c) => c.checked)) {
      any = true;
      L.push('', 'Component test (mode 3):');
      for (const c of ticked) L.push(`  [${c.checked ? 'x' : ' '}] ${c.dataset.c}${c.checked ? ' works' : ''}`);
    }
    if (results.d2.length) {
      any = true;
      L.push('', 'D2 units (pin 7):');
      for (const r of results.d2) {
        const head = `  ${r.ecu.name} [${hex(r.ecu.addr)}]${r.id ? ` ID ${r.id.ascii || r.id.hex}` : ''}: `;
        if (r.absent) L.push(`${head}no answer`);
        else if (r.error) L.push(`${head}error: ${r.error}`);
        else if (!r.dtcs.length) L.push(`${head}no stored faults`);
        else { L.push(`${head}${r.dtcs.length} fault(s)`); for (const d of r.dtcs) L.push(`    ${d.code}  ${d.text}  (raw ${hex(d.raw)})`); }
      }
    }
    if (!any) L.push('', 'No codes read yet.');
    return L.join('\n');
  }
  function renderReport() {
    const r = $('report');
    r.textContent = buildReport();
    r.classList.remove('muted');
  }
  $('btn-copy-report').onclick = () => navigator.clipboard && navigator.clipboard.writeText(buildReport());

  // ---------------------------------------------------------------- reference tables
  const refTables = [
    ...Object.entries(UNITS).map(([k, u]) => ({ key: `blink:${k}`, label: `Blink: ${u.name}`, rows: Object.entries(u.table) })),
    ...ECUS.filter((e) => D2_DTC[hex(e.addr)]).map((e) => ({
      key: `d2:${e.id}`, label: `D2: ${e.name}`,
      rows: Object.entries(D2_DTC[hex(e.addr)]).map(([raw, [code, text]]) => [code, `${text} (raw ${raw})`]),
    })),
  ];
  $('ref-unit').innerHTML = refTables.map((t) => `<option value="${t.key}">${esc(t.label)}</option>`).join('');
  function renderRef() {
    const t = refTables.find((x) => x.key === $('ref-unit').value) || refTables[0];
    const f = $('ref-filter').value.trim().toLowerCase();
    $('ref-table').tBodies[0].innerHTML = t.rows
      .filter(([c, txt]) => !f || c.toLowerCase().includes(f) || txt.toLowerCase().includes(f))
      .map(([c, txt]) => `<tr><td>${esc(c)}</td><td>${esc(txt)}</td></tr>`).join('');
  }
  $('ref-filter').oninput = renderRef;
  $('ref-unit').onchange = renderRef;
  renderRef();

  // ---------------------------------------------------------------- persist settings
  const persistIds = ['flash-unit', 'flash-mode', 'opt-echo', 'opt-ka', 'opt-rt', 'opt-lat', 'opt-m3press', 'opt-m3gap',
    'opt-press', 'opt-gap', 'opt-end', 'opt-merge'];
  try {
    const saved = JSON.parse(localStorage.getItem('v850.settings2') || '{}');
    for (const id of persistIds) if (saved[id] !== undefined) $(id).value = saved[id];
  } catch (_) {}
  for (const id of persistIds) $(id).addEventListener('change', () => {
    const s = {};
    for (const i of persistIds) s[i] = $(i).value;
    localStorage.setItem('v850.settings2', JSON.stringify(s));
  });
  // clamp the press duration – never anywhere near the 5 s erase threshold
  for (const [id, def] of [['opt-press', 1500], ['opt-m3press', 1200]]) {
    $(id).addEventListener('change', () => { $(id).value = Math.min(2500, Math.max(1000, num(id) || def)); });
  }
  $('opt-m3gap').addEventListener('change', () => { $('opt-m3gap').value = Math.min(2500, Math.max(1100, num('opt-m3gap') || 1500)); });

  // ---------------------------------------------------------------- offline / install (PWA)
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    navigator.serviceWorker.register('sw.js').then((reg) => {
      log('info', 'offline cache: service worker registered');
      return navigator.serviceWorker.ready;
    }).then(() => { $('offline').hidden = false; })
      .catch((e) => log('warn', `offline cache unavailable: ${e.message}`));
  }
  let installPrompt = null;
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    installPrompt = e;
    $('btn-install').hidden = false;
  });
  $('btn-install').onclick = async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    await installPrompt.userChoice;
    installPrompt = null;
    $('btn-install').hidden = true;
  };
  window.addEventListener('appinstalled', () => { $('btn-install').hidden = true; });

  window.addEventListener('beforeunload', () => { if (transport) transport.close(); });
  refreshButtons();
  log('info', 'ready');
})();
