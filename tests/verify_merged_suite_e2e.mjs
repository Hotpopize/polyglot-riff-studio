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
    '.webmanifest': 'application/manifest+json; charset=utf-8'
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
        if (!txt.includes('favicon.ico') && !txt.includes('ERR_FAILED') && !txt.includes('ERR_CONNECTION_REFUSED')) {
          this.consoleErrors.push(txt);
        }
      }
    });
    await this.send('Runtime.enable');
    await this.send('Page.enable');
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

async function waitUntil(session, predicateJs, timeoutMs = 10000, desc = 'condition') {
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
  assert.ok(browserPath, 'Chrome or Edge executable must be present for E2E verification');

  const { server, port } = await startStaticServer(ROOT_DIR);
  const debugPort = 9334 + Math.floor(Math.random() * 400);
  const userDataDir = path.join(ROOT_DIR, `.tmp_merged_e2e_profile_${Date.now()}`);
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
      width: 1440,
      height: 1100,
      deviceScaleFactor: 1.5,
      mobile: false
    });

    console.log('\n=== 1. Verifying 3-Tab Hub & Zero-Error Boot ===');
    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${port}/index.html` });
    await waitUntil(cdp, `
      document.readyState === 'complete' &&
      Boolean(document.getElementById('suite-frame')?.contentDocument?.getElementById('cards-container')) &&
      document.getElementById('suite-frame').contentDocument.querySelectorAll('#cards-container > div').length >= 4
    `, 12000, 'Atelier iframe ready');

    const navAudit = await cdp.eval(`(() => ({
      desktopTabs: Array.from(document.querySelectorAll('.app-tab')).map(b => b.textContent.trim()),
      mobileTabs: Array.from(document.querySelectorAll('.app-tab-mobile')).map(b => b.textContent.trim()),
      activeApp: document.getElementById('suite-frame')?.getAttribute('data-active-app')
    }))()`);
    check('Hub renders exactly 3 desktop tabs (Atelier, Switcher, Anthems & Rhythm)',
      navAudit.desktopTabs.length === 3 &&
      navAudit.desktopTabs[0].includes('Atelier') &&
      navAudit.desktopTabs[1].includes('Switcher') &&
      navAudit.desktopTabs[2].includes('Anthems'),
      JSON.stringify(navAudit.desktopTabs)
    );
    check('Hub renders exactly 3 mobile dock tabs',
      navAudit.mobileTabs.length === 3,
      JSON.stringify(navAudit.mobileTabs)
    );
    check('Default Hub app is Atelier v3.1',
      navAudit.activeApp === 'polyglot_riff_studio_v3_1_atelier_edition.html',
      navAudit.activeApp
    );

    console.log('\n=== 2. Verifying Merged Focus Lounge in Atelier & No-Recall SyncBus ===');
    // Test Focus Lounge open, step, close
    const loungeCheck = await cdp.eval(`(() => {
      const w = document.getElementById('suite-frame').contentWindow;
      w.openFocusLounge();
      const openVisible = !w.document.getElementById('focus-lounge-modal').classList.contains('hidden');
      const stageBefore = w.document.getElementById('fl-stage-badge').textContent.trim();
      w.stepFocusLounge(1);
      const stageAfter = w.document.getElementById('fl-stage-badge').textContent.trim();
      w.closeFocusLounge();
      const closedHidden = w.document.getElementById('focus-lounge-modal').classList.contains('hidden');
      return { openVisible, stageBefore, stageAfter, closedHidden };
    })()`);
    check('Atelier Focus Lounge opens, advances stage, and closes cleanly',
      loungeCheck.openVisible &&
      loungeCheck.stageBefore.startsWith('1.') &&
      loungeCheck.stageAfter.startsWith('2.') &&
      loungeCheck.closedHidden,
      JSON.stringify(loungeCheck)
    );

    // Switch culture & arena on Atelier, then verify no snap-back after 700ms
    await cdp.eval(`(() => {
      const w = document.getElementById('suite-frame').contentWindow;
      w.selectPersona('AT_VIE');
      w.changeArena('polo');
    })()`);
    await new Promise(r => setTimeout(r, 700));
    const atelierHold = await cdp.eval(`(() => {
      const w = document.getElementById('suite-frame').contentWindow;
      const st = w.getAtelierState();
      return {
        ctxReg: window.PolyglotSyncBus.getContext().registerId,
        ctxArena: window.PolyglotSyncBus.getContext().arena,
        atelierLang: st.activeLang,
        atelierArena: st.activeArena
      };
    })()`);
    check('Atelier culture (AT_VIE) and arena (polo) hold steady after 700ms without recall snap-back',
      atelierHold.ctxReg === 'AT_VIE' &&
      atelierHold.ctxArena === 'polo' &&
      atelierHold.atelierLang === 'AT_VIE' &&
      atelierHold.atelierArena === 'polo',
      JSON.stringify(atelierHold)
    );

    console.log('\n=== 3. Verifying Switcher Sync, Step Persistence & No Async Ping-Pong ===');
    await cdp.eval(`loadApp('czech_register_switcher_widget.html')`);
    await waitUntil(cdp, `
      Boolean(document.getElementById('suite-frame')?.contentDocument?.querySelector('[x-data]')?._x_dataStack?.[0]?.activeLang)
    `, 12000, 'Switcher Alpine ready');
    await new Promise(r => setTimeout(r, 700));
    const switcherInitial = await cdp.eval(`(() => {
      const d = document.getElementById('suite-frame').contentDocument;
      const scope = d.querySelector('[x-data]')._x_dataStack[0];
      return { activeLang: scope.activeLang, stepIndex: scope.stepIndex };
    })()`);
    check('Switcher receives AT_VIE (de) from Atelier and holds steady after 700ms',
      switcherInitial.activeLang === 'de',
      JSON.stringify(switcherInitial)
    );

    // Advance card step, switch language to RU, verify step doesn't get overwritten after 700ms
    await cdp.eval(`(async () => {
      const d = document.getElementById('suite-frame').contentDocument;
      const scope = d.querySelector('[x-data]')._x_dataStack[0];
      await scope.selectLang('ru');
      scope.nextCard();
    })()`);
    await new Promise(r => setTimeout(r, 700));
    const switcherAfterRu = await cdp.eval(`(() => {
      const d = document.getElementById('suite-frame').contentDocument;
      const scope = d.querySelector('[x-data]')._x_dataStack[0];
      return {
        activeLang: scope.activeLang,
        stepIndex: scope.stepIndex,
        hubReg: window.PolyglotSyncBus.getContext().registerId
      };
    })()`);
    check('Switcher selectLang(ru) + nextCard() persists without async ping-pong or step reset',
      switcherAfterRu.activeLang === 'ru' &&
      switcherAfterRu.stepIndex === 1 &&
      switcherAfterRu.hubReg === 'RU_ALA',
      JSON.stringify(switcherAfterRu)
    );

    console.log('\n=== 4. Verifying Anthems Sync, Track 6 Stability, Beat Lab & Teleprompter ===');
    await cdp.eval(`loadApp('regional_lyric_flashcards.html')`);
    await waitUntil(cdp, `
      typeof document.getElementById('suite-frame')?.contentWindow?.getAnthemState === 'function' &&
      Boolean(document.getElementById('suite-frame')?.contentDocument?.getElementById('trackTabs')?.children.length === 6)
    `, 12000, 'Anthems ready');
    await new Promise(r => setTimeout(r, 700));

    const anthemsSyncInit = await cdp.eval(`(() => {
      const w = document.getElementById('suite-frame').contentWindow;
      return w.getAnthemState();
    })()`);
    check('Anthems receives RU_ALA (index 2) and polo arena cleanly',
      anthemsSyncInit.currentIdx === 2 && anthemsSyncInit.activeArenaId === 'polo',
      JSON.stringify(anthemsSyncInit)
    );

    // Test nextTrack() syncs Hub and Track 6 (WEEKND) stays on Track 6 after 700ms
    await cdp.eval(`(() => {
      const w = document.getElementById('suite-frame').contentWindow;
      w.nextTrack(); // 2 -> 3 (EN_YYC)
    })()`);
    await new Promise(r => setTimeout(r, 200));
    const afterNextTrack = await cdp.eval(`(() => {
      const w = document.getElementById('suite-frame').contentWindow;
      return { currentIdx: w.getAnthemState().currentIdx, hubReg: window.PolyglotSyncBus.getContext().registerId };
    })()`);
    check('Anthems nextTrack() updates Hub 3D Dial context to EN_YYC',
      afterNextTrack.currentIdx === 3 && afterNextTrack.hubReg === 'EN_YYC',
      JSON.stringify(afterNextTrack)
    );

    await cdp.eval(`(() => {
      const w = document.getElementById('suite-frame').contentWindow;
      w.selectTrack(5); // WEEKND
    })()`);
    await new Promise(r => setTimeout(r, 700));
    const weekndHold = await cdp.eval(`(() => {
      const w = document.getElementById('suite-frame').contentWindow;
      const st = w.getAnthemState();
      const title = w.document.getElementById('cardTitle')?.textContent.trim();
      return { currentIdx: st.currentIdx, title };
    })()`);
    check('Selecting Track 6 (WEEKND) holds steady after 700ms without snapping back',
      weekndHold.currentIdx === 5 && weekndHold.title === 'One of the Girls',
      JSON.stringify(weekndHold)
    );

    // Merged Beat Lab & Teleprompter checks
    const beatAndTpCheck = await cdp.eval(`(() => {
      const w = document.getElementById('suite-frame').contentWindow;
      w.toggleBeatLabDrawer(true);
      const drawerOpen = !w.document.getElementById('beatLabDrawer').classList.contains('hidden');
      const stepBtn = w.document.querySelector('[data-beat-track="kick"][data-beat-step="2"]');
      const beforeCls = stepBtn.className;
      stepBtn.click();
      const afterCls = w.document.querySelector('[data-beat-track="kick"][data-beat-step="2"]').className;
      w.openRhythmTeleprompter();
      const tpOpen = !w.document.getElementById('rhythmTeleprompterModal').classList.contains('hidden');
      w.closeRhythmTeleprompter();
      const tpClosed = w.document.getElementById('rhythmTeleprompterModal').classList.contains('hidden');
      return { drawerOpen, toggled: beforeCls !== afterCls, tpOpen, tpClosed };
    })()`);
    check('Merged 16-Step Beat Lab opens and toggles steps; Teleprompter opens & closes cleanly',
      beatAndTpCheck.drawerOpen && beatAndTpCheck.toggled && beatAndTpCheck.tpOpen && beatAndTpCheck.tpClosed,
      JSON.stringify(beatAndTpCheck)
    );

    const contentBugFixes = await cdp.eval(`(() => {
      const w = document.getElementById('suite-frame').contentWindow;
      const hl = w.highlightTokensSafe('po robotě, bo motor', ['bo'], 'bo', false);
      const bridge = w.findMatchingBridge('CZ_OVA', 'ES_SOT');
      return {
        hl,
        bridgeFrom: bridge?.from_register || null,
        bridgeTo: bridge?.to_register || null,
        bridgeText: bridge?.text || ''
      };
    })()`);
    check('Word-boundary highlighter matches standalone "bo" and never inside "robotě"',
      contentBugFixes.hl.includes('po robotě, <mark') && contentBugFixes.hl.includes('>bo</mark> motor'),
      contentBugFixes.hl
    );
    check('findMatchingBridge(CZ_OVA, ES_SOT) never falls back to EN_YYC -> ES_SOT',
      contentBugFixes.bridgeFrom !== 'EN_YYC' && !contentBugFixes.bridgeText.includes('Listen, bud'),
      JSON.stringify(contentBugFixes)
    );

    console.log('\n=== 5. Verifying Unified Cross-App FSRS Recall ===');
    // Switch back to CZ_OVA (index 0) and grade E_CZ_3 / CZ_OVA_COUNT = 5
    await cdp.eval(`(async () => {
      const w = document.getElementById('suite-frame').contentWindow;
      w.selectTrack(0);
      w.selectLyricArena('terrace');
      w.selectStage('CURIOSITY');
      await w.gradeAnthemPivot(5);
    })()`);
    await new Promise(r => setTimeout(r, 200));
    const fsrsStored = await cdp.eval(`(() => {
      const raw = localStorage.getItem('polyglot_unified_fsrs_v42');
      return raw ? JSON.parse(raw) : null;
    })()`);
    check('Anthem FSRS grade persists to unified store polyglot_unified_fsrs_v42',
      Boolean(fsrsStored && fsrsStored.schemaVersion === '4.2' && Object.keys(fsrsStored.byEdgeId || {}).length >= 1),
      JSON.stringify(fsrsStored)
    );

    // Reload Hub and switch to Atelier to confirm unified FSRS overlay on Atelier edges
    await cdp.eval(`loadApp('polyglot_riff_studio_v3_1_atelier_edition.html')`);
    await waitUntil(cdp, `
      typeof document.getElementById('suite-frame')?.contentWindow?.getAtelierState === 'function' &&
      Boolean(document.getElementById('suite-frame')?.contentWindow?.getAtelierState()?.edges?.length)
    `, 12000, 'Atelier reloaded');
    const atelierOverlay = await cdp.eval(`(() => {
      const w = document.getElementById('suite-frame').contentWindow;
      const e = w.getAtelierState().edges.find(x => x.id === 'E_CZ_3');
      return e ? { id: e.id, drills: e.drills, stability: e.stability } : null;
    })()`);
    check('Unified FSRS grade from Anthems overlays into Atelier E_CZ_3 edge state',
      Boolean(atelierOverlay && atelierOverlay.drills >= 4 && atelierOverlay.stability > 3.2),
      JSON.stringify(atelierOverlay)
    );

    console.log('\n=== 6. Verifying Root Legacy Redirect Stubs ===');
    const redirects = [
      {
        file: 'polyglot_riff_studio_v1_zero_corporate.html',
        expectedApp: 'polyglot_riff_studio_v3_1_atelier_edition.html',
        verifyReadyJs: `Boolean(document.getElementById('suite-frame')?.contentDocument?.getElementById('focus-lounge-modal')) && !document.getElementById('suite-frame').contentDocument.getElementById('focus-lounge-modal').classList.contains('hidden')`,
        desc: 'Lounge stub opens Atelier Focus Lounge'
      },
      {
        file: 'polyglot_riff_studio_v3_0_neo4j_srs_heatmap.html',
        expectedApp: 'polyglot_riff_studio_v3_1_atelier_edition.html',
        verifyReadyJs: `Boolean(document.getElementById('suite-frame')?.contentDocument?.getElementById('view-graph')) && !document.getElementById('suite-frame').contentDocument.getElementById('view-graph').classList.contains('hidden')`,
        desc: 'SRS Map stub opens Atelier Force-Graph'
      },
      {
        file: 'polyglot_audio_rhythm_studio_v4_5.html',
        expectedApp: 'regional_lyric_flashcards.html',
        verifyReadyJs: `Boolean(document.getElementById('suite-frame')?.contentDocument?.getElementById('beatLabDrawer')) && !document.getElementById('suite-frame').contentDocument.getElementById('beatLabDrawer').classList.contains('hidden')`,
        desc: 'Rhythm v4.5 stub opens Anthems Beat Lab'
      }
    ];

    for (const r of redirects) {
      await cdp.send('Page.navigate', { url: `http://127.0.0.1:${port}/${r.file}` });
      await waitUntil(cdp, `
        window.location.pathname.endsWith('/index.html') &&
        document.getElementById('suite-frame')?.getAttribute('data-active-app') === '${r.expectedApp}' &&
        ${r.verifyReadyJs}
      `, 12000, r.desc);
      check(r.desc, true);
    }

    check('Zero browser console errors & zero uncaught page exceptions across merged suite',
      cdp.consoleErrors.length === 0 && cdp.pageExceptions.length === 0,
      `consoleErrors=${JSON.stringify(cdp.consoleErrors)}, exceptions=${JSON.stringify(cdp.pageExceptions)}`
    );

    console.log(`\nALL ${passedChecks} MERGED-SUITE E2E CHECKS PASSED!`);
  } finally {
    if (cdp) cdp.close();
    proc.kill();
    server.close();
    await new Promise(r => setTimeout(r, 400));
    fs.rmSync(userDataDir, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error('\nVERIFICATION FAILED:', err);
  process.exit(1);
});
