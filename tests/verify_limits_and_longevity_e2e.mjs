import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const CHROME_CANDIDATES = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
];

function startStaticServer(rootDir) {
  const mime = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.md': 'text/markdown; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.webmanifest': 'application/manifest+json; charset=utf-8',
    '.cypher': 'text/plain; charset=utf-8'
  };
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const reqPath = decodeURIComponent((req.url || '/').split('?')[0]);
      const safeRel = reqPath === '/' ? 'index.html' : reqPath.replace(/^\/+/, '');
      const fullPath = path.join(rootDir, safeRel);
      if (!fullPath.startsWith(rootDir) || !fs.existsSync(fullPath) || fs.statSync(fullPath).isDirectory()) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      const ext = path.extname(fullPath).toLowerCase();
      res.writeHead(200, { 'Content-Type': mime[ext] || 'application/octet-stream' });
      res.end(fs.readFileSync(fullPath));
    });
    server.listen(0, '127.0.0.1', () => {
      resolve({ server, port: server.address().port });
    });
  });
}

async function waitForJsonVersion(debugPort, timeoutMs = 10000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const r = await fetch(`http://127.0.0.1:${debugPort}/json/list`);
      if (r.ok) {
        const list = await r.json();
        const page = list.find(t => t.type === 'page' && t.webSocketDebuggerUrl);
        if (page) return page.webSocketDebuggerUrl;
      }
    } catch {}
    await new Promise(r => setTimeout(r, 150));
  }
  throw new Error('Timed out waiting for headless browser CDP endpoint');
}

class CdpSession {
  constructor(wsUrl) {
    this.wsUrl = wsUrl;
    this.id = 0;
    this.pending = new Map();
    this.consoleErrors = [];
    this.pageExceptions = [];
  }

  async connect() {
    this.ws = new WebSocket(this.wsUrl);
    await new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve, { once: true });
      this.ws.addEventListener('error', reject, { once: true });
    });
    this.ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(String(ev.data));
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      } else if (msg.method === 'Runtime.exceptionThrown') {
        this.pageExceptions.push(msg.params.exceptionDetails?.text || JSON.stringify(msg.params));
      } else if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
        const txt = (msg.params.args || []).map(a => a.value ?? a.description ?? '').join(' ');
        if (!txt.includes('favicon.ico') && !txt.includes('ERR_FAILED') && !txt.includes('ERR_CONNECTION_REFUSED') && !txt.includes('ERR_INTERNET_DISCONNECTED')) {
          this.consoleErrors.push(txt);
        }
      }
    });
    await this.send('Runtime.enable');
    await this.send('Page.enable');
    await this.send('Network.enable');
  }

  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async eval(expression) {
    const res = await this.send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true
    });
    if (res.exceptionDetails) {
      throw new Error(`Eval exception: ${res.exceptionDetails.text} ${JSON.stringify(res.exceptionDetails.exception || {})}`);
    }
    return res.result?.value;
  }

  close() {
    this.ws?.close();
  }
}

let passedChecks = 0;
function check(label, condition, detail = '') {
  assert.ok(condition, `FAILED: ${label}${detail ? ` — ${detail}` : ''}`);
  passedChecks++;
  console.log(`  [PASS] ${label}`);
}

async function waitUntil(session, predicateJs, timeoutMs = 12000, desc = 'condition') {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const ok = await session.eval(predicateJs);
      if (ok === true) return;
    } catch {}
    await new Promise(r => setTimeout(r, 100));
  }
  throw new Error(`Timed out waiting for ${desc}`);
}

async function main() {
  const browserPath = CHROME_CANDIDATES.find(p => fs.existsSync(p));
  assert.ok(browserPath, 'Chrome or Edge executable must be present for limits E2E verification');

  const { server, port } = await startStaticServer(ROOT_DIR);
  const debugPort = 9434 + Math.floor(Math.random() * 400);
  const userDataDir = path.join(ROOT_DIR, `.tmp_limits_e2e_profile_${Date.now()}`);
  fs.mkdirSync(userDataDir, { recursive: true });

  const proc = spawn(browserPath, [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    `--remote-debugging-port=${debugPort}`,
    `--user-data-dir=${userDataDir}`,
    'about:blank'
  ], { stdio: 'ignore' });

  let cdp;
  try {
    const wsUrl = await waitForJsonVersion(debugPort);
    cdp = new CdpSession(wsUrl);
    await cdp.connect();
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 390,
      height: 844,
      deviceScaleFactor: 2,
      mobile: true
    });

    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${port}/index.html` });
    await waitUntil(cdp, `
      document.readyState === 'complete' &&
      Boolean(window.PolyglotFSRS) &&
      Boolean(window.PolyglotUserVault) &&
      Boolean(window.PolyglotVoiceShadow?.estimatePitchHz) &&
      Boolean(document.getElementById('suite-frame')?.contentDocument?.querySelectorAll('#cards-container > div').length >= 4)
    `, 15000, 'Hub & Studio ready for limits probing');

    console.log('\n=== Axis 1. Time-Travel FSRS Forgetting Curve & Rusty Re-Trigger ===');
    const decayProof = await cdp.eval(`(() => {
      const fsrs = window.PolyglotFSRS;
      const rec = fsrs.recordGrade({
        edgeId: 'LIMIT_DECAY_EDGE',
        cardUid: 'LIMIT_C1',
        score: 5,
        latencyMs: 1100,
        verifiedBy: 'mic',
        channel: 'mouth',
        f0DeltaSt: -4.3,
        noiseVerified: true
      });
      const baseTs = Date.parse(rec.updatedAt);
      const horizons = [0, 7, 30, 60, 365].map(d => fsrs.computeDynamicState(rec, baseTs + d * 86400000));

      // Backdate in localStorage by 60 days and verify getRecord + overlayEdges reflect real elapsed forgetting
      const raw = JSON.parse(localStorage.getItem(fsrs.STORAGE_KEY));
      raw.byEdgeId['LIMIT_DECAY_EDGE'].updatedAt = new Date(Date.now() - 60 * 86400000).toISOString();
      localStorage.setItem(fsrs.STORAGE_KEY, JSON.stringify(raw));
      const backdatedRec = fsrs.getRecord({ edgeId: 'LIMIT_DECAY_EDGE' });
      const overlayArr = [{ id: 'LIMIT_DECAY_EDGE', target: 'LIMIT_C1', weight: 0.9, stability: 4.0, daysAgo: 0, drills: 1 }];
      fsrs.overlayEdges(overlayArr);
      return {
        retrievabilities: horizons.map(h => h.retrievability),
        daysSeries: horizons.map(h => h.daysAgo),
        rustySeries: horizons.map(h => h.rusty),
        backdatedDaysAgo: backdatedRec.daysAgo,
        backdatedR: backdatedRec.retrievability,
        backdatedRusty: backdatedRec.rusty,
        overlaidDaysAgo: overlayArr[0].daysAgo,
        overlaidR: overlayArr[0].retrievability,
        overlaidRusty: overlayArr[0].rusty
      };
    })()`);
    check('Axis 1: FSRS decays monotonically across 0d->7d->30d->60d->365d & re-triggers rusty edges',
      decayProof.retrievabilities[0] > decayProof.retrievabilities[1] &&
      decayProof.retrievabilities[1] > decayProof.retrievabilities[2] &&
      decayProof.retrievabilities[2] > decayProof.retrievabilities[3] &&
      decayProof.retrievabilities[3] > decayProof.retrievabilities[4] &&
      decayProof.rustySeries[0] === false &&
      decayProof.rustySeries[3] === true &&
      decayProof.backdatedDaysAgo >= 59 &&
      decayProof.backdatedRusty === true &&
      decayProof.overlaidDaysAgo >= 59 &&
      decayProof.overlaidR < 65 &&
      decayProof.overlaidRusty === true,
      JSON.stringify(decayProof)
    );

    console.log('\n=== Axis 2. Multi-Device Vault Round-Trip, Monotonic Proof Merge, 3k Scale & QuotaExceededError ===');
    const vaultProof = await cdp.eval(`(() => {
      const fsrs = window.PolyglotFSRS;
      const vaultApi = window.PolyglotUserVault;
      const fc = vaultApi.saveFieldCapture({
        kind: 'froze',
        registerId: 'CZ_OVA',
        arenaId: 'terrace',
        text: 'Limit test field capture',
        note: 'Device A'
      });

      const beforeStats = fsrs.getProofStats();
      const exported = vaultApi.exportVault();

      // Simulate fresh Device B import
      localStorage.removeItem(fsrs.STORAGE_KEY);
      localStorage.removeItem(vaultApi.STORAGE_KEY);
      vaultApi.importVault(exported);
      const afterStats = fsrs.getProofStats();
      const afterRec = fsrs.getRecord({ edgeId: 'LIMIT_DECAY_EDGE' });

      // Simulate Device B logging a newer 'self' review — must NOT downgrade Device A's 'mouth' channel or noiseVerified!
      vaultApi.importVault({
        vaultFormat: 'polyglot-user-vault',
        schemaVersion: '1.0',
        reviewEvents: [{
          eventId: 'evt_dev_b_self_newer',
          ts: new Date(Date.now() + 60000).toISOString(),
          deviceId: 'dev_B',
          edgeId: 'LIMIT_DECAY_EDGE',
          cardUid: 'LIMIT_C1',
          score: 3,
          stability: 8.8,
          retrievability: 91,
          drills: 2,
          verifiedBy: 'self',
          noiseVerified: false
        }],
        lyricRemixes: [],
        fieldCaptures: []
      });
      const mergedRec = fsrs.getRecord({ edgeId: 'LIMIT_DECAY_EDGE' });

      // Stress 3,000 reviewEvents + 150 fieldCaptures -> bounded compaction
      const bulkEvents = Array.from({ length: 3000 }, (_, i) => ({
        eventId: 'evt_bulk_' + i,
        ts: new Date(Date.now() - (3000 - i) * 1000).toISOString(),
        deviceId: 'dev_bulk',
        edgeId: 'BULK_EDGE_' + (i % 40),
        cardUid: 'BULK_C_' + (i % 40),
        score: 4,
        stability: 10.5,
        retrievability: 96,
        drills: 3,
        verifiedBy: 'cloze'
      }));
      const bulkCaptures = Array.from({ length: 150 }, (_, i) => ({
        id: 'fc_bulk_' + i,
        kind: 'heard',
        registerId: 'AT_VIE',
        arenaId: 'wien',
        text: 'Bulk capture #' + i,
        createdAt: new Date(Date.now() - (150 - i) * 1000).toISOString()
      }));
      vaultApi.importVault({
        vaultFormat: 'polyglot-user-vault',
        schemaVersion: '1.0',
        reviewEvents: bulkEvents,
        fieldCaptures: bulkCaptures,
        lyricRemixes: []
      });
      const summaryAfterBulk = vaultApi.getSummary();
      const healthAfterBulk = vaultApi.getStorageHealth();

      // Simulate single QuotaExceededError on localStorage.setItem for Vault key -> graceful compaction to <= 500 + warning
      const origSetItem = Storage.prototype.setItem;
      let throwOnce = true;
      let warningEvtFired = false;
      window.addEventListener('polyglot:storage-warning', () => { warningEvtFired = true; }, { once: true });
      Storage.prototype.setItem = function (k, v) {
        if (throwOnce && k === vaultApi.STORAGE_KEY) {
          throwOnce = false;
          const err = new Error('Simulated mobile 5MB QuotaExceededError');
          err.name = 'QuotaExceededError';
          throw err;
        }
        return origSetItem.call(this, k, v);
      };
      try {
        vaultApi.saveFieldCapture({ kind: 'landed', registerId: 'EN_YYC', arenaId: 'polo', text: 'Survived quota compaction', note: 'Quota test' });
      } finally {
        Storage.prototype.setItem = origSetItem;
      }
      const summaryAfterQuota = vaultApi.getSummary();
      const healthAfterQuota = vaultApi.getStorageHealth();

      return {
        beforeStats,
        afterStats,
        afterRecTier: afterRec?.proofTier || null,
        afterRecMouth: afterRec?.channels?.mouth || 0,
        afterRecNoise: afterRec?.noiseVerified || false,
        afterRecF0: afterRec?.f0DeltaSt ?? null,
        mergedTier: mergedRec?.proofTier || null,
        mergedMouth: mergedRec?.channels?.mouth || 0,
        mergedNoise: mergedRec?.noiseVerified || false,
        mergedVerifiedBy: mergedRec?.verifiedBy || null,
        bulkEventsCount: summaryAfterBulk.reviewEventsCount,
        bulkCapturesCount: summaryAfterBulk.fieldCapturesCount,
        approxBytesAfterBulk: healthAfterBulk.approxBytes,
        eventsAfterQuota: summaryAfterQuota.reviewEventsCount,
        warningEvtFired,
        quotaWarningMsg: healthAfterQuota.quotaWarning || ''
      };
    })()`);
    check('Axis 2a: Vault export->import preserves 100% of mouth/noise/latency telemetry & monotonic proof tier',
      vaultProof.beforeStats.mouthVerifiedCount === vaultProof.afterStats.mouthVerifiedCount &&
      vaultProof.beforeStats.noiseVerifiedCount === vaultProof.afterStats.noiseVerifiedCount &&
      vaultProof.beforeStats.medianLatencyMs === vaultProof.afterStats.medianLatencyMs &&
      vaultProof.afterRecTier === 'mouth' &&
      vaultProof.afterRecMouth >= 80 &&
      vaultProof.afterRecNoise === true &&
      vaultProof.afterRecF0 === -4.3 &&
      vaultProof.mergedTier === 'mouth' &&
      vaultProof.mergedMouth >= 80 &&
      vaultProof.mergedNoise === true &&
      vaultProof.mergedVerifiedBy === 'mic',
      JSON.stringify(vaultProof)
    );
    check('Axis 2b: Vault bounds 3k events (<=2000) & 150 captures (<=120) and survives QuotaExceededError via compaction',
      vaultProof.bulkEventsCount <= 2000 &&
      vaultProof.bulkCapturesCount <= 120 &&
      vaultProof.approxBytesAfterBulk > 50000 &&
      vaultProof.eventsAfterQuota <= 500 &&
      vaultProof.warningEvtFired &&
      vaultProof.quotaWarningMsg.includes('Quota'),
      JSON.stringify(vaultProof)
    );

    console.log('\n=== Axis 3. Real WebAudio YIN F0 DSP Signal Battery (90Hz-360Hz, Chirp, Noise, Silence) ===');
    const dspProof = await cdp.eval(`(() => {
      const est = window.PolyglotVoiceShadow.estimatePitchHz;
      const sr = 48000;
      let seed = 1337;
      const nextWhite = () => {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return (seed / 4294967296) * 2 - 1;
      };
      const synth = (hz, noiseAmp = 0, len = 2048) => {
        const buf = new Float32Array(len);
        for (let i = 0; i < len; i++) {
          const t = i / sr;
          buf[i] = 0.5 * Math.sin(2 * Math.PI * hz * t)
            + 0.35 * Math.sin(2 * Math.PI * 2 * hz * t)
            + (noiseAmp ? nextWhite() * noiseAmp : 0);
        }
        return buf;
      };
      const targets = [
        ['m90', 90, 0],
        ['m125', 125, 0],
        ['m125_noise', 125, 0.12],
        ['f210', 210, 0],
        ['f290', 290, 0],
        ['f360', 360, 0]
      ];
      const results = {};
      let maxErrPct = 0;
      for (const [k, hz, n] of targets) {
        const got = est(synth(hz, n), sr);
        const errPct = got ? Math.abs((got - hz) / hz) * 100 : 999;
        if (errPct > maxErrPct) maxErrPct = errPct;
        results[k] = { got: got ? Number(got.toFixed(1)) : null, errPct: Number(errPct.toFixed(2)) };
      }
      // Pitch-drop chirp: 160 Hz -> 123.3 Hz (-4.5 ST)
      const fStart = est(synth(160, 0), sr);
      const fEnd = est(synth(123.3, 0), sr);
      const chirpSt = (fStart && fEnd) ? Number((12 * Math.log2(fEnd / fStart)).toFixed(2)) : null;

      const silenceGot = est(new Float32Array(2048), sr);
      const pureNoise = Float32Array.from({ length: 2048 }, () => nextWhite() * 0.25);
      const noiseGot = est(pureNoise, sr);

      return { results, maxErrPct: Number(maxErrPct.toFixed(2)), chirpSt, silenceGot, noiseGot };
    })()`);
    check('Axis 3: YIN CMNDF tracks 90Hz-360Hz within <2.5% err (no octave halving), detects -4.5 ST drop & rejects silence/noise',
      dspProof.maxErrPct < 2.5 &&
      dspProof.chirpSt !== null &&
      dspProof.chirpSt <= -4.2 &&
      dspProof.chirpSt >= -4.8 &&
      dspProof.silenceGot === null &&
      dspProof.noiseGot === null,
      JSON.stringify(dspProof)
    );

    console.log('\n=== Axis 4. True Airplane-Mode Offline PWA Survival (Service Worker v4.15 Cache) ===');
    await cdp.eval(`(async () => {
      if ('serviceWorker' in navigator) {
        await navigator.serviceWorker.register('./sw.js');
        await navigator.serviceWorker.ready;
      }
    })()`);
    await waitUntil(cdp, `
      (async () => {
        const names = await caches.keys();
        if (!names.includes('polyglot-riff-studio-v4.15')) return false;
        const c = await caches.open('polyglot-riff-studio-v4.15');
        const keys = await c.keys();
        return keys.length >= 25;
      })()
    `, 12000, 'sw.js v4.15 cache populated');

    const cachedCount = await cdp.eval(`(async () => {
      const c = await caches.open('polyglot-riff-studio-v4.15');
      return (await c.keys()).length;
    })()`);

    // Enable strict CDP offline mode and reload page cleanly
    await cdp.send('Network.emulateNetworkConditions', {
      offline: true,
      latency: 0,
      downloadThroughput: 0,
      uploadThroughput: 0
    });
    await cdp.send('Page.reload', { ignoreCache: false });
    await waitUntil(cdp, `
      document.readyState === 'complete' &&
      Boolean(document.getElementById('suite-frame')?.contentDocument?.querySelectorAll('#cards-container > div').length >= 4)
    `, 12000, 'Atelier rendered while completely OFFLINE');

    await cdp.eval(`loadApp('czech_register_switcher_widget.html', { registerId: 'CZ_OVA' })`);
    await waitUntil(cdp, `
      Boolean(document.getElementById('suite-frame')?.contentDocument?.getElementById('switcher-listen-btn'))
    `, 10000, 'Switcher loaded OFFLINE');

    await cdp.eval(`loadApp('regional_lyric_flashcards.html', { registerId: 'CZ_OVA' })`);
    await waitUntil(cdp, `
      Boolean(document.getElementById('suite-frame')?.contentDocument?.querySelectorAll('[data-stanza-id]').length >= 4)
    `, 10000, 'Anthems loaded OFFLINE');

    await cdp.eval(`document.getElementById('hub-brief-btn')?.click()`);
    await waitUntil(cdp, `
      !document.getElementById('precall-brief-sheet')?.classList.contains('hidden')
    `, 6000, 'Pre-Call Brief opened OFFLINE');

    const offlineAmbushOk = await cdp.eval(`(() => {
      document.getElementById('ambush-mode-btn')?.click();
      for (let i = 0; i < 5; i++) {
        document.querySelector('#ambush-card [data-ambush-grade="5"]')?.click();
      }
      const ok = Boolean(document.getElementById('ambush-summary-stamp'));
      closePreCallBriefSheet();
      return ok;
    })()`);

    await cdp.send('Network.emulateNetworkConditions', {
      offline: false,
      latency: 0,
      downloadThroughput: -1,
      uploadThroughput: -1
    });

    check('Axis 4: Real airplane-mode reload renders all 3 tabs + executes 60s Ambush from sw.js v4.15 cache',
      cachedCount >= 25 && offlineAmbushOk,
      JSON.stringify({ cachedCount, offlineAmbushOk })
    );

    console.log('\n=== Axis 5. Multilingual Lexical STT Folding Torture (DE ß, RU ё, CZ, ES, Rejection) ===');
    const lexProof = await cdp.eval(`(() => {
      const lex = window.PolyglotVoiceShadow.evaluateLexicalMatch;
      return {
        deSharpS: lex('kein grosses Tam-Tam', 'kein großes Tam-Tam').hitRatio,
        ruYo: lex('все сделано по красоте', 'Всё сделано по красоте').hitRatio,
        czNoAccents: lex('odlozime kravaty na prvni dobrou', 'Odložíme kravaty na první dobrou').hitRatio,
        esPunct: lex('mojate con la jugada', '¿Mójate con la jugada?').hitRatio,
        wrongLang: lex('hello how are you today', 'Odložíme kravaty na první dobrou').hitRatio
      };
    })()`);
    check('Axis 5: Lexical matcher scores 100% across DE ß/ss, RU ё/е, CZ, ES & 0% on wrong-language noise',
      lexProof.deSharpS === 1 &&
      lexProof.ruYo === 1 &&
      lexProof.czNoAccents === 1 &&
      lexProof.esPunct === 1 &&
      lexProof.wrongLang === 0,
      JSON.stringify(lexProof)
    );

    console.log('\n=== Axis 6. Narrow 360x740 Portrait, 844x390 Landscape & Rapid-Churn Endurance ===');
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 360,
      height: 740,
      deviceScaleFactor: 2,
      mobile: true
    });
    await new Promise(r => setTimeout(r, 150));
    const narrowCheck = await cdp.eval(`(() => {
      const nav = document.querySelector('nav');
      const btns = Array.from(nav.querySelectorAll('button')).filter(b => b.getBoundingClientRect().width > 0);
      const minBtnH = Math.min(...btns.map(b => b.getBoundingClientRect().height));
      return { scrollWidth: nav.scrollWidth, clientWidth: nav.clientWidth, visibleBtns: btns.length, minBtnH: Math.round(minBtnH) };
    })()`);

    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 844,
      height: 390,
      deviceScaleFactor: 2,
      mobile: true
    });
    await cdp.eval(`document.getElementById('hub-brief-btn')?.click()`);
    await waitUntil(cdp, `!document.getElementById('precall-brief-sheet')?.classList.contains('hidden')`, 5000, 'Landscape Brief opened');
    const landscapeCheck = await cdp.eval(`(() => {
      const panel = document.querySelector('#precall-brief-sheet .m3-sheet-panel');
      const r = panel.getBoundingClientRect();
      return { width: Math.round(r.width), bottom: Math.round(r.bottom), right: Math.round(r.right) };
    })()`);

    // Rapid churn: 20 Brief/Ambush cycles + 15 tab hops -> zero leaked intervals or exceptions
    const churnProof = await cdp.eval(`(() => {
      for (let i = 0; i < 20; i++) {
        setBriefRunnerMode(i % 2 === 0 ? 'ambush' : 'brief');
        closePreCallBriefSheet();
      }
      const tabs = ['polyglot_riff_studio_v3_1_atelier_edition.html', 'czech_register_switcher_widget.html', 'regional_lyric_flashcards.html'];
      for (let i = 0; i < 15; i++) {
        loadApp(tabs[i % 3]);
      }
      return { timerCleared: briefState.timerId === null };
    })()`);

    check('Axis 6: 360px nav fits without overflow, 844x390 landscape Brief fits, & 20+15 rapid churn leaks 0 timers',
      narrowCheck.scrollWidth <= 360 &&
      narrowCheck.minBtnH >= 44 &&
      landscapeCheck.right <= 844 &&
      landscapeCheck.bottom <= 390 &&
      churnProof.timerCleared,
      JSON.stringify({ narrowCheck, landscapeCheck, churnProof })
    );

    check('Zero browser console errors & zero uncaught page exceptions across limits & stress suite',
      cdp.consoleErrors.length === 0 && cdp.pageExceptions.length === 0,
      `consoleErrors=${JSON.stringify(cdp.consoleErrors)}, exceptions=${JSON.stringify(cdp.pageExceptions)}`
    );

    console.log(`\nALL ${passedChecks} LIMITS & LONGEVITY E2E CHECKS PASSED!`);
  } finally {
    if (cdp) cdp.close();
    proc.kill();
    server.close();
    await new Promise(r => setTimeout(r, 400));
    try {
      fs.rmSync(userDataDir, { recursive: true, force: true, maxRetries: 6, retryDelay: 250 });
    } catch (_) { }
  }
}

main().catch((err) => {
  console.error('\nLIMITS VERIFICATION FAILED:', err);
  process.exit(1);
});
