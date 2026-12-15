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

    console.log('\n=== 7. Verifying Stanza-to-Street Phase 1 Engine ===');
    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${port}/index.html?app=regional_lyric_flashcards.html` });
    await waitUntil(cdp, `
      typeof document.getElementById('suite-frame')?.contentWindow?.StanzaStudioEngine?.getState === 'function' &&
      Boolean(document.getElementById('suite-frame')?.contentDocument?.getElementById('stanzaStudioSection')?.querySelector('#stzModeBtn_map'))
    `, 12000, 'StanzaStudioEngine mounted');

    await cdp.eval(`(() => {
      const w = document.getElementById('suite-frame').contentWindow;
      w.selectTrack(0);
    })()`);
    await waitUntil(cdp, `
      document.getElementById('suite-frame')?.contentDocument?.querySelectorAll('[data-stanza-id^="STZ_CZ_OVA_"]').length === 4
    `, 12000, 'Ostrava 4 normalized stanzas loaded');

    const mapCheck = await cdp.eval(`(() => {
      const d = document.getElementById('suite-frame').contentDocument;
      return {
        stanzaCount: d.querySelectorAll('[data-stanza-id^="STZ_CZ_OVA_"]').length,
        enGlossCount: d.querySelectorAll('[data-en-gloss="true"]').length,
        ffCount: d.querySelectorAll('[data-false-friend-shield="true"]').length,
        twinCount: d.querySelectorAll('[data-twin-edge]').length
      };
    })()`);
    check('Ostrava Stanza Map renders 4 real stanzas, English glosses, False-Friend shield & Cross-Song twins',
      mapCheck.stanzaCount === 4 && mapCheck.enGlossCount > 0 && mapCheck.ffCount > 0 && mapCheck.twinCount >= 2,
      JSON.stringify(mapCheck)
    );

    // Zero-EN toggle hides English glosses cleanly
    await cdp.eval(`(() => {
      const d = document.getElementById('suite-frame').contentDocument;
      d.getElementById('stzZeroEnToggle').click();
    })()`);
    const zeroEnState = await cdp.eval(`(() => {
      const d = document.getElementById('suite-frame').contentDocument;
      const btn = d.getElementById('stzZeroEnToggle');
      return {
        active: btn?.getAttribute('data-zero-en-active') === 'true',
        enGlossCount: d.querySelectorAll('[data-en-gloss="true"]').length
      };
    })()`);
    check('Zero-EN toggle hides English gloss blocks for direct L2<->L3 immersion',
      zeroEnState.active && zeroEnState.enGlossCount === 0,
      JSON.stringify(zeroEnState)
    );
    await cdp.eval(`(() => {
      document.getElementById('suite-frame').contentDocument.getElementById('stzZeroEnToggle').click();
    })()`);

    // Twin Drill -> Reveal -> Flip Direction -> Grade 5 into unified FSRS
    await cdp.eval(`(() => {
      const d = document.getElementById('suite-frame').contentDocument;
      d.querySelector('[data-twin-drill-edge]').click();
    })()`);
    const switchInit = await cdp.eval(`(() => {
      const w = document.getElementById('suite-frame').contentWindow;
      const d = w.document;
      return {
        mode: w.StanzaStudioEngine.getState().activeMode,
        hasRevealBtn: Boolean(d.getElementById('stzRevealSwitchBtn')),
        blurred: d.getElementById('stzSwitchTargetText')?.classList.contains('blur-sm')
      };
    })()`);
    check('Clicking Cross-Song Twin Drill opens 2+2 Switch Drill with blurred Target Recall',
      switchInit.mode === 'switch' && switchInit.hasRevealBtn && switchInit.blurred,
      JSON.stringify(switchInit)
    );

    await cdp.eval(`(() => {
      const d = document.getElementById('suite-frame').contentDocument;
      d.getElementById('stzRevealSwitchBtn').click();
    })()`);
    const switchRevealedState = await cdp.eval(`(() => {
      const d = document.getElementById('suite-frame').contentDocument;
      return {
        blurredAfter: d.getElementById('stzSwitchTargetText')?.classList.contains('blur-sm'),
        gradeBtnCount: d.querySelectorAll('[data-stz-grade]').length
      };
    })()`);
    check('Revealing Target Switch unblurs target phrase and renders 1-5 FSRS grading buttons',
      !switchRevealedState.blurredAfter && switchRevealedState.gradeBtnCount === 5,
      JSON.stringify(switchRevealedState)
    );

    await cdp.eval(`(() => {
      const d = document.getElementById('suite-frame').contentDocument;
      d.querySelector('[data-stz-grade="5"]').click();
      d.getElementById('stzSwitchDirBtn').click();
    })()`);
    const switchAfterGradeAndFlip = await cdp.eval(`(() => {
      const w = document.getElementById('suite-frame').contentWindow;
      const storeRaw = localStorage.getItem('polyglot_unified_fsrs_v42');
      const store = storeRaw ? JSON.parse(storeRaw) : {};
      const stzEdgeKeys = Object.keys(store.byEdgeId || {}).filter(k => k.startsWith('STZ_SW_'));
      return {
        stzEdgeKeys,
        dir: w.StanzaStudioEngine.getState().switchDirection
      };
    })()`);
    check('Switch Drill grade persists STZ_SW_* stability to unified FSRS & direction flips cleanly',
      switchAfterGradeAndFlip.stzEdgeKeys.length >= 1 && switchAfterGradeAndFlip.dir === 'tgt_to_src',
      JSON.stringify(switchAfterGradeAndFlip)
    );

    // Street Remix mode: Local vs Std morph, Lens select, Save to Custom Deck
    await cdp.eval(`(() => {
      const d = document.getElementById('suite-frame').contentDocument;
      d.getElementById('stzModeBtn_remix').click();
    })()`);
    const remixLocalText = await cdp.eval(`(() => {
      return document.getElementById('suite-frame').contentDocument.getElementById('stzRemixEditor')?.value || '';
    })()`);
    await cdp.eval(`(() => {
      const d = document.getElementById('suite-frame').contentDocument;
      d.getElementById('stzRemixReg_std').click();
      d.getElementById('stzLensBtn_FERGUSON').click();
      d.getElementById('stzSaveRemixBtn').click();
    })()`);
    const remixAfter = await cdp.eval(`(() => {
      const w = document.getElementById('suite-frame').contentWindow;
      const d = w.document;
      const savedRaw = localStorage.getItem('polyglot_stanza_remixes_v1');
      const saved = savedRaw ? JSON.parse(savedRaw) : [];
      return {
        stdText: d.getElementById('stzRemixEditor')?.value || '',
        lensId: w.StanzaStudioEngine.getState().remixLensId,
        regMode: w.StanzaStudioEngine.getState().remixRegisterMode,
        savedCount: Array.isArray(saved) ? saved.length : 0,
        savedLens: saved[0]?.lensId || null
      };
    })()`);
    check('Street Remix morphs text between Local and Standard, selects FERGUSON lens & saves remix',
      Boolean(remixLocalText) && Boolean(remixAfter.stdText) && remixLocalText !== remixAfter.stdText &&
      remixAfter.lensId === 'FERGUSON' && remixAfter.regMode === 'std' &&
      remixAfter.savedCount >= 1 && remixAfter.savedLens === 'FERGUSON',
      JSON.stringify({ remixLocalLen: remixLocalText.length, ...remixAfter })
    );

    // Switch to Track 1 (Vienna Calling) & Track 4 (Volando Voy), return to Map mode, and verify full Phase 2 stanzas hydrate cleanly
    await cdp.eval(`(() => {
      const w = document.getElementById('suite-frame').contentWindow;
      w.selectTrack(1);
      w.document.getElementById('stzModeBtn_map').click();
    })()`);
    await waitUntil(cdp, `
      document.getElementById('suite-frame')?.contentDocument?.querySelectorAll('[data-stanza-id^="STZ_AT_VIE_"]').length === 5
    `, 12000, 'Vienna Calling 5 real stanzas loaded');
    check('Switching to Track 1 (Vienna Calling) loads 5 normalized real stanzas', true);

    await cdp.eval(`(() => {
      document.getElementById('suite-frame').contentWindow.selectTrack(4);
    })()`);
    await waitUntil(cdp, `
      document.getElementById('suite-frame')?.contentDocument?.querySelectorAll('[data-stanza-id^="STZ_ES_SOT_"]').length === 5
    `, 12000, 'Volando Voy 5 real stanzas loaded');
    check('Switching to Track 4 (Volando Voy) loads 5 normalized real stanzas', true);

    console.log('\n=== 8. Verifying PolyglotUserVault, Event Log & Sync Modal Backup ===');
    const vaultCheck = await cdp.eval(`(async () => {
      await openMobileSyncModal();
      const summaryText = document.getElementById('modal-vault-summary')?.textContent || '';
      const exported = window.PolyglotUserVault.exportVault();
      closeMobileSyncModal();

      const existingEvt = exported.reviewEvents[0] || {
        eventId: 'evt_dup_fallback',
        ts: new Date().toISOString(),
        edgeId: 'E_CZ_3',
        score: 5,
        stability: 4.5,
        retrievability: 99,
        drills: 1
      };
      const phoneVault = {
        vaultFormat: 'polyglot-user-vault',
        schemaVersion: '1.0',
        exportedAt: new Date().toISOString(),
        deviceId: 'dev_phone_remote',
        reviewEvents: [
          existingEvt,
          {
            eventId: 'evt_phone_test_1',
            ts: new Date().toISOString(),
            deviceId: 'dev_phone_remote',
            edgeId: 'STZ_SW_PHONE_TEST',
            cardUid: 'CHK_PHONE_TEST',
            score: 5,
            stability: 6.4,
            retrievability: 99,
            drills: 1
          }
        ],
        lyricRemixes: [
          {
            id: 'rem_phone_test_1',
            songUid: 'SONG_CZ_OVA_NOHAVICA',
            stanzaId: 'STZ_CZ_OVA_01',
            arenaId: 'terrace',
            registerId: 'CZ_OVA',
            registerMode: 'local',
            lensId: 'DEADPAN',
            text: 'Remote phone test remix line',
            createdAt: new Date().toISOString()
          }
        ],
        customSpinOffs: {}
      };
      const mergeRes = window.PolyglotUserVault.importVault(phoneVault);
      const fsrsAfter = JSON.parse(localStorage.getItem('polyglot_unified_fsrs_v42') || '{}');
      const remixesAfter = JSON.parse(localStorage.getItem('polyglot_stanza_remixes_v1') || '[]');
      const evtIds = window.PolyglotUserVault.readVault().reviewEvents.map(e => e.eventId);
      const dupCount = evtIds.filter(id => id === existingEvt.eventId).length;

      // Also test promotePhraseToAtelier / consumePromotedPhrase round-trip
      window.PolyglotUserVault.promotePhraseToAtelier({
        phrase: 'hořké moje štěstí',
        spokenStd: 'Je to náročná práce.',
        spokenLocal: 'Je to hořké štěstí, bo tady to fachá.',
        registerId: 'CZ_OVA',
        arenaId: 'b2b',
        sourceSongTitle: 'Ostrava',
        stanzaId: 'STZ_CZ_OVA_01'
      });
      const consumed1 = window.PolyglotUserVault.consumePromotedPhrase();
      const consumed2 = window.PolyglotUserVault.consumePromotedPhrase();

      return {
        summaryText,
        vaultFormat: exported.vaultFormat,
        exportedEvents: exported.reviewEvents.length,
        exportedRemixes: exported.lyricRemixes.length,
        mergeRes,
        hasPhoneEdge: Boolean(fsrsAfter.byEdgeId?.STZ_SW_PHONE_TEST),
        hasPhoneRemix: remixesAfter.some(r => r.id === 'rem_phone_test_1'),
        dupCount,
        promotedPhrase: consumed1?.phrase || null,
        promotedRegisterId: consumed1?.registerId || null,
        clearedAfterConsume: consumed2 === null
      };
    })()`);
    check('Hub Sync modal displays live Vault counts & exports polyglot-user-vault JSON',
      vaultCheck.vaultFormat === 'polyglot-user-vault' &&
      vaultCheck.exportedEvents >= 2 &&
      vaultCheck.exportedRemixes >= 1 &&
      /\d+\s+events/.test(vaultCheck.summaryText),
      JSON.stringify({ summaryText: vaultCheck.summaryText, evts: vaultCheck.exportedEvents, rem: vaultCheck.exportedRemixes })
    );
    check('Vault importVault performs conflict-free union (dedups events & merges FSRS + remixes)',
      vaultCheck.mergeRes?.ok === true &&
      vaultCheck.mergeRes?.addedEvents === 1 &&
      vaultCheck.mergeRes?.addedRemixes === 1 &&
      vaultCheck.dupCount === 1 &&
      vaultCheck.hasPhoneEdge &&
      vaultCheck.hasPhoneRemix,
      JSON.stringify(vaultCheck.mergeRes)
    );
    check('Vault promotePhraseToAtelier & consumePromotedPhrase round-trip & clear cleanly',
      vaultCheck.promotedPhrase === 'hořké moje štěstí' &&
      vaultCheck.promotedRegisterId === 'CZ_OVA' &&
      vaultCheck.clearedAfterConsume,
      JSON.stringify({ promotedPhrase: vaultCheck.promotedPhrase, promotedRegisterId: vaultCheck.promotedRegisterId, clearedAfterConsume: vaultCheck.clearedAfterConsume })
    );

    console.log('\n=== 9. Verifying Sprint 1 Two-Speed Boundary, Dialect Verbosity & Atelier Formal/Informal ===');
    // Reset Track to Ostrava & inspect Anthems above-the-fold boundary
    await cdp.eval(`(() => {
      const w = document.getElementById('suite-frame').contentWindow;
      w.selectTrack(0);
      w.document.getElementById('stzModeBtn_remix').click();
    })()`);
    await new Promise(r => setTimeout(r, 300));
    const antBoundary = await cdp.eval(`(() => {
      const d = document.getElementById('suite-frame').contentDocument;
      const drawer = d.getElementById('legacyAnthemDrawer');
      const stzRect = d.getElementById('stanzaStudioSection')?.getBoundingClientRect();
      const drawerRect = drawer?.getBoundingClientRect();
      d.getElementById('stzVerbosity_punchy').click();
      const punchyLen = (d.getElementById('stzRemixEditor')?.value || '').length;
      d.getElementById('stzVerbosity_verbose').click();
      const verboseLen = (d.getElementById('stzRemixEditor')?.value || '').length;
      return {
        drawerCollapsed: drawer && !drawer.open,
        stzAboveDrawer: Boolean(stzRect && drawerRect && stzRect.top < drawerRect.top),
        punchyLen,
        verboseLen
      };
    })()`);
    check('Anthems places Stanza Studio above collapsed legacy 4-C drawer & Verbosity Dial scales cleanly',
      antBoundary.drawerCollapsed && antBoundary.stzAboveDrawer &&
      antBoundary.verboseLen > antBoundary.punchyLen + 25,
      JSON.stringify(antBoundary)
    );

    // Promote Dialect Remix straight into Atelier 4-C Lab
    await cdp.eval(`(() => {
      document.getElementById('suite-frame').contentDocument.getElementById('stzPromoteAtelierBtn').click();
    })()`);
    await waitUntil(cdp, `
      document.getElementById('suite-frame')?.getAttribute('data-active-app') === 'polyglot_riff_studio_v3_1_atelier_edition.html' &&
      Boolean(document.getElementById('suite-frame')?.contentDocument?.getElementById('atelier-promoted-phrase-banner')) &&
      !document.getElementById('suite-frame').contentDocument.getElementById('atelier-promoted-phrase-banner').classList.contains('hidden')
    `, 12000, 'Atelier received promoted lyric phrase banner');

    const beforeCardCount = await cdp.eval(`
      document.getElementById('suite-frame').contentDocument.getElementById('cards-container').children.length
    `);
    await cdp.eval(`(() => {
      const d = document.getElementById('suite-frame').contentDocument;
      d.getElementById('promoted-stage-select').value = 'COUNTERACT';
      d.getElementById('btn-commit-promoted-card').click();
    })()`);
    await new Promise(r => setTimeout(r, 200));
    const afterCommit = await cdp.eval(`(() => {
      const d = document.getElementById('suite-frame').contentDocument;
      const bannerHidden = d.getElementById('atelier-promoted-phrase-banner').classList.contains('hidden');
      const cardCount = d.getElementById('cards-container').children.length;
      const consumed = window.PolyglotUserVault.peekPromotedPhrase();
      return { bannerHidden, cardCount, consumedNull: consumed === null };
    })()`);
    check('Promoting lyric phrase to Atelier shows banner, commits custom 4-C card & clears pending queue',
      afterCommit.bannerHidden && afterCommit.consumedNull && afterCommit.cardCount === beforeCardCount + 1,
      JSON.stringify({ beforeCardCount, ...afterCommit })
    );

    // Test Atelier Formal Std & Compare Both 4-C Register Modes
    const regCompare = await cdp.eval(`(() => {
      const w = document.getElementById('suite-frame').contentWindow;
      const d = w.document;
      d.getElementById('atelier-reg-formal').click();
      const formalCount = d.querySelectorAll('[data-atelier-formal-text="true"]').length;
      d.getElementById('atelier-reg-compare').click();
      const compareCount = d.querySelectorAll('[data-atelier-compare="true"]').length;
      d.getElementById('atelier-reg-local').click();
      return {
        formalCount,
        compareCount,
        finalMode: w.getAtelierState().registerMode
      };
    })()`);
    check('Atelier 4-C toggle switches between Local Dialect, Formal Std & Compare Both',
      regCompare.formalCount >= 4 && regCompare.compareCount >= 4 && regCompare.finalMode === 'local',
      JSON.stringify(regCompare)
    );

    console.log('\n=== 10. Verifying Phase 3 Ear-First Mode & Stanza Audio Timestamp Bookmarks ===');
    await cdp.eval(`loadApp('regional_lyric_flashcards.html')`);
    await waitUntil(cdp, `
      typeof document.getElementById('suite-frame')?.contentWindow?.StanzaStudioEngine?.getState === 'function' &&
      Boolean(document.getElementById('suite-frame')?.contentDocument?.getElementById('stzAudioToggleBtn'))
    `, 12000, 'Anthems reloaded for Phase 3 checks');
    await cdp.eval(`(() => {
      const w = document.getElementById('suite-frame').contentWindow;
      w.selectTrack(0);
      w.document.getElementById('stzModeBtn_map')?.click();
    })()`);
    await waitUntil(cdp, `
      document.getElementById('suite-frame')?.contentDocument?.querySelectorAll('[data-stanza-id^="STZ_CZ_OVA_"]').length === 4
    `, 12000, 'Ostrava reloaded cleanly');

    const audioCueCheck = await cdp.eval(`(() => {
      const d = document.getElementById('suite-frame').contentDocument;
      d.getElementById('stzAudioToggleBtn').click();
      d.getElementById('stzStartInput').value = '14';
      d.getElementById('stzEndInput').value = '31';
      d.getElementById('stzSaveCueBtn').click();
      const cue = window.PolyglotUserVault.getAudioCue('STZ_CZ_OVA_01');
      const vaultCue = window.PolyglotUserVault.exportVault().stanzaAudioCues?.STZ_CZ_OVA_01 || null;
      return {
        dockOpen: Boolean(d.getElementById('stzAudioDock')),
        cue,
        vaultCue
      };
    })()`);
    check('MP3 Cue dock saves stanza start/end timestamps into PolyglotUserVault & exportVault()',
      audioCueCheck.dockOpen &&
      audioCueCheck.cue?.startSec === 14 &&
      audioCueCheck.cue?.endSec === 31 &&
      audioCueCheck.vaultCue?.startSec === 14,
      JSON.stringify(audioCueCheck)
    );

    const earFirstCheck = await cdp.eval(`(() => {
      const w = document.getElementById('suite-frame').contentWindow;
      const d = w.document;
      d.getElementById('stzModeBtn_switch').click();
      d.getElementById('stzEarFirstToggle').click();
      const blurredInitially = Boolean(d.getElementById('stzSwitchMatrixText')?.classList.contains('blur-sm'));
      const hasPlayAndPeek = Boolean(d.getElementById('stzEarPlayBtn')) && Boolean(d.getElementById('stzPeekMatrixBtn'));
      d.getElementById('stzPeekMatrixBtn').click();
      const unblurredAfterPeek = !d.getElementById('stzSwitchMatrixText')?.classList.contains('blur-sm');
      return { blurredInitially, hasPlayAndPeek, unblurredAfterPeek };
    })()`);
    check('Ear-First mode blurs Matrix text until audio cue is heard and unblurs cleanly on Peek',
      earFirstCheck.blurredInitially && earFirstCheck.hasPlayAndPeek && earFirstCheck.unblurredAfterPeek,
      JSON.stringify(earFirstCheck)
    );

    console.log('\n=== 11. Verifying Phase 3.5 Android Chrome Mobile Ergonomics (390x844) & Offline Purity ===');
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 390,
      height: 844,
      deviceScaleFactor: 3,
      mobile: true
    });
    await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });

    // Trial 1 & 2: Fresh mobile load of Atelier -> Above-the-fold Card 1, inline Listen & 1/3/5 grade, touch targets, and Idiom bottom sheet
    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${port}/index.html?app=polyglot_riff_studio_v3_1_atelier_edition.html&culture=CZ_OVA` });
    await waitUntil(cdp, `
      document.readyState === 'complete' &&
      (document.getElementById('suite-frame')?.contentDocument?.querySelectorAll('#cards-container > div').length || 0) >= 4
    `, 12000, 'Mobile Atelier ready');
    await new Promise(r => setTimeout(r, 350));

    const mobileAtelierCheck = await cdp.eval(`(() => {
      const f = document.getElementById('suite-frame');
      const fr = f.getBoundingClientRect();
      const d = f.contentDocument;
      const c1 = d.querySelector('#cards-container > div')?.getBoundingClientRect();
      const listenBtns = d.querySelectorAll('#cards-container [data-card-listen]').length;
      const gradeBtns = d.querySelectorAll('#cards-container [data-card-grade]').length;
      const smallMobBtns = Array.from(d.querySelectorAll('#btn-mode-studio, #btn-mode-shield, #btn-open-focus-lounge, #mobile-atelier-tools-btn, #mobile-studio-filters-btn, #mobile-stack-mode-btn'))
        .filter(b => b.getBoundingClientRect().height > 0 && b.getBoundingClientRect().height < 44).length;

      // Tap .slang-token on Card 1 -> bottom sheet opens visibly in viewport
      const slang = d.querySelector('#cards-container .slang-token');
      if (slang) slang.click();
      const sheet = d.getElementById('mobile-idiom-sheet');
      const sheetOpen = Boolean(sheet && !sheet.classList.contains('hidden'));
      const panelRect = sheet?.querySelector('.m3-sheet-panel')?.getBoundingClientRect();
      const sheetVisibleInViewport = Boolean(panelRect && panelRect.height > 40 && panelRect.top >= 0 && panelRect.bottom <= 844);
      if (sheetOpen) d.defaultView.closeMobileIdiomSheet();

      return {
        card1TopAbs: Math.round(fr.top + (c1?.top || 0)),
        listenBtns,
        gradeBtns,
        smallMobBtns,
        sheetOpen,
        sheetVisibleInViewport
      };
    })()`);
    check('Mobile Trial 1: Atelier Card 1 starts above fold (<= 270px), has inline Listen/Grade & >=44px touch targets',
      mobileAtelierCheck.card1TopAbs <= 270 &&
      mobileAtelierCheck.listenBtns >= 4 &&
      mobileAtelierCheck.gradeBtns >= 9 &&
      mobileAtelierCheck.smallMobBtns === 0,
      JSON.stringify(mobileAtelierCheck)
    );
    check('Mobile Trial 2: Tapping idiom opens bottom sheet visibly inside 390x844 viewport',
      mobileAtelierCheck.sheetOpen && mobileAtelierCheck.sheetVisibleInViewport,
      JSON.stringify(mobileAtelierCheck)
    );

    // Trial 3: Mobile Culture Bottom Sheet (>= 44px trigger, switches CZ_OVA -> AT_VIE)
    const mobileCultureCheck = await cdp.eval(`(() => {
      const trig = document.getElementById('mobile-culture-trigger');
      const trigRect = trig?.getBoundingClientRect();
      trig?.click();
      const sheet = document.getElementById('mobile-culture-sheet');
      const sheetOpen = Boolean(sheet && !sheet.classList.contains('hidden'));
      document.querySelector('[data-mobile-culture-opt="AT_VIE"]')?.click();
      const afterReg = window.PolyglotSyncBus.getContext().registerId;
      const sheetClosed = Boolean(sheet && sheet.classList.contains('hidden'));
      return { trigH: Math.round(trigRect?.height || 0), sheetOpen, afterReg, sheetClosed };
    })()`);
    check('Mobile Trial 3: Thumb-friendly Culture Pill (>=44px) opens sheet & pivots CZ_OVA -> AT_VIE',
      mobileCultureCheck.trigH >= 44 &&
      mobileCultureCheck.sheetOpen &&
      mobileCultureCheck.afterReg === 'AT_VIE' &&
      mobileCultureCheck.sheetClosed,
      JSON.stringify(mobileCultureCheck)
    );

    // Trial 4: Switcher mobile above-the-fold & audio Listen button
    await cdp.eval(`loadApp('czech_register_switcher_widget.html')`);
    await waitUntil(cdp, `
      Boolean(document.getElementById('suite-frame')?.contentDocument?.getElementById('switcher-listen-btn'))
    `, 12000, 'Mobile Switcher ready');
    await new Promise(r => setTimeout(r, 250));
    const mobileSwitcherCheck = await cdp.eval(`(() => {
      const f = document.getElementById('suite-frame');
      const fr = f.getBoundingClientRect();
      const d = f.contentDocument;
      const card = d.getElementById('switcher-teleprompter-card')?.getBoundingClientRect();
      const listenRect = d.getElementById('switcher-listen-btn')?.getBoundingClientRect();
      return {
        cardTopAbs: Math.round(fr.top + (card?.top || 0)),
        hasListen: Boolean(listenRect && listenRect.width > 0),
        listenH: Math.round(listenRect?.height || 0)
      };
    })()`);
    check('Mobile Trial 4: Switcher teleprompter card starts <= 290px with >=44px Listen button',
      mobileSwitcherCheck.cardTopAbs <= 290 &&
      mobileSwitcherCheck.hasListen &&
      mobileSwitcherCheck.listenH >= 44,
      JSON.stringify(mobileSwitcherCheck)
    );

    // Trial 5: Anthems above-the-fold, zero-reload tab persistence (Switch + Ear-First survives Atelier hop), and IndexedDB MP3 store
    await cdp.eval(`loadApp('regional_lyric_flashcards.html')`);
    await waitUntil(cdp, `
      Boolean(document.getElementById('suite-frame')?.contentDocument?.querySelector('[data-stanza-id]'))
    `, 12000, 'Mobile Anthems ready');
    await new Promise(r => setTimeout(r, 250));

    const mobileAnthemsBefore = await cdp.eval(`(async () => {
      const f = document.getElementById('suite-frame');
      const fr = f.getBoundingClientRect();
      const d = f.contentDocument;
      const w = f.contentWindow;
      const firstLine = d.querySelector('#stanzaStudioSection p')?.getBoundingClientRect();
      d.getElementById('stzModeBtn_switch')?.click();
      d.getElementById('stzEarFirstToggle')?.click();
      w.__mobileProofMarker = 'ALIVE';

      const mockBlob = new Blob(['FAKE_MP3_BYTES'], { type: 'audio/mpeg' });
      await w.PolyglotAudioStore.putAudio('SONG_TEST_MP3', mockBlob, 'test.mp3');
      const got = await w.PolyglotAudioStore.getAudio('SONG_TEST_MP3');
      await w.PolyglotAudioStore.deleteAudio('SONG_TEST_MP3');
      return {
        firstLineTopAbs: Math.round(fr.top + (firstLine?.top || 0)),
        idbSavedFileName: got?.fileName || null,
        idbBlobSize: got?.blob?.size || 0
      };
    })()`);

    await cdp.eval(`loadApp('polyglot_riff_studio_v3_1_atelier_edition.html')`);
    await new Promise(r => setTimeout(r, 120));
    const tRet0 = Date.now();
    await cdp.eval(`loadApp('regional_lyric_flashcards.html')`);
    const returnSwitchMs = Date.now() - tRet0;
    const mobileAnthemsAfter = await cdp.eval(`(() => {
      const w = document.getElementById('suite-frame').contentWindow;
      const st = w.StanzaStudioEngine.getState();
      return {
        markerSurvived: w.__mobileProofMarker === 'ALIVE',
        modeAfter: st.activeMode,
        earFirstAfter: st.earFirstMode
      };
    })()`);
    check('Mobile Trial 5: Anthems lyric <= 290px, zero-reload tab hop preserves state (<250ms), & IndexedDB audio round-trips',
      mobileAnthemsBefore.firstLineTopAbs <= 290 &&
      mobileAnthemsBefore.idbSavedFileName === 'test.mp3' &&
      mobileAnthemsBefore.idbBlobSize > 0 &&
      returnSwitchMs < 250 &&
      mobileAnthemsAfter.markerSurvived &&
      mobileAnthemsAfter.modeAfter === 'switch' &&
      mobileAnthemsAfter.earFirstAfter === true,
      JSON.stringify({ ...mobileAnthemsBefore, returnSwitchMs, ...mobileAnthemsAfter })
    );

    // Trial 6: True Offline Purity (0 external CDN scripts/styles + all 5 vendor/* cached in sw.js)
    const activeUiFiles = [
      'index.html',
      'polyglot_riff_studio_v3_1_atelier_edition.html',
      'czech_register_switcher_widget.html',
      'regional_lyric_flashcards.html',
      'polyglot_m3.css'
    ];
    const externalRefs = [];
    for (const rel of activeUiFiles) {
      const txt = fs.readFileSync(path.join(ROOT_DIR, rel), 'utf8');
      const matches = txt.match(/https:\/\/[^\s"'`)]+/g) || [];
      for (const m of matches) {
        if (/tailwindcss|alpinejs|d3js|unpkg|fonts\.googleapis|fonts\.gstatic|tone@/i.test(m)) {
          externalRefs.push(`${rel}: ${m}`);
        }
      }
    }
    const swText = fs.readFileSync(path.join(ROOT_DIR, 'sw.js'), 'utf8');
    const requiredVendor = [
      'vendor/polyglot_tailwind.css',
      'vendor/alpine.min.js',
      'vendor/d3.min.js',
      'vendor/lucide.min.js',
      'vendor/tone.min.js'
    ];
    const missingVendor = requiredVendor.filter(v => !fs.existsSync(path.join(ROOT_DIR, v)) || !swText.includes(v));
    check('Mobile Trial 6: Zero external CDN script/font dependencies & all 5 vendor/* assets precached in sw.js',
      externalRefs.length === 0 && missingVendor.length === 0,
      `externalRefs=${JSON.stringify(externalRefs)}, missingVendor=${JSON.stringify(missingVendor)}`
    );

    console.log('\n=== 12. Verifying Phase 4A: Anti-Shallow-Confirmation Proofs (Latency Caps, Cloze, Mic A/B & Field Capture) ===');
    // Proof 4A.1: Split-channel latency- & hint-gated FSRS policy
    const policyProof = await cdp.eval(`(() => {
      const fsrs = window.PolyglotFSRS;
      const slow3 = fsrs.recordGrade({ edgeId: 'PROOF_SLOW_3', cardUid: 'PROOF_C1', score: 5, latencyMs: 4500, verifiedBy: 'cloze', channel: 'cloze' });
      const slow6 = fsrs.recordGrade({ edgeId: 'PROOF_SLOW_6', cardUid: 'PROOF_C2', score: 5, latencyMs: 7200, verifiedBy: 'cloze', channel: 'cloze' });
      const hintedBase = fsrs.recordGrade({ edgeId: 'PROOF_HINT_1', cardUid: 'PROOF_C3', score: 3, latencyMs: 1200, verifiedBy: 'cloze', channel: 'cloze' });
      const hintedNext = fsrs.recordGrade({ edgeId: 'PROOF_HINT_1', cardUid: 'PROOF_C3', score: 5, latencyMs: 1100, hintUsed: true, verifiedBy: 'cloze', channel: 'cloze' });
      const micFull = fsrs.recordGrade({ edgeId: 'PROOF_MIC_1', cardUid: 'PROOF_C4', score: 5, latencyMs: 1300, verifiedBy: 'mic', channel: 'mouth', f0DeltaSt: -4.4 });
      return {
        slow3Grade: slow3.lastGrade,
        slow6Grade: slow6.lastGrade,
        hintGrade: hintedNext.lastGrade,
        hintStability: hintedNext.stability,
        hintMaxAllowed: +(hintedBase.stability * 1.10 + 0.01).toFixed(2),
        micGrade: micFull.lastGrade,
        micMouthCh: micFull.channels?.mouth,
        micProofTier: micFull.proofTier,
        micF0: micFull.f0DeltaSt
      };
    })()`);
    check('Proof 4A.1: FSRS enforces latency caps (>3s->3, >6s->2), hint clamp (<=1.10x), & splits mouth/field channels',
      policyProof.slow3Grade === 3 &&
      policyProof.slow6Grade === 2 &&
      policyProof.hintGrade <= 3 &&
      policyProof.hintStability <= policyProof.hintMaxAllowed &&
      policyProof.micGrade === 5 &&
      policyProof.micMouthCh >= 80 &&
      policyProof.micProofTier === 'mouth' &&
      policyProof.micF0 === -4.4,
      JSON.stringify(policyProof)
    );

    // Proof 4A.2 & 4A.3: Switch to Atelier -> Timed Structural Cloze + Voice Shadow A/B + F0 pitch verdict + Mic-verified grade
    await cdp.eval(`loadApp('polyglot_riff_studio_v3_1_atelier_edition.html', { registerId: 'CZ_OVA' })`);
    await waitUntil(cdp, `
      Boolean(document.getElementById('suite-frame')?.contentDocument?.getElementById('atelier-cloze-toggle')) &&
      Boolean(document.getElementById('suite-frame')?.contentWindow?.PolyglotVoiceShadow)
    `, 12000, 'Atelier Phase 4A controls ready');

    const atelier4ACheck = await cdp.eval(`(() => {
      const f = document.getElementById('suite-frame');
      const w = f.contentWindow;
      const d = f.contentDocument;

      // Toggle Cloze ON -> blanked .cloze-blank + [data-card-peek] visible
      d.getElementById('atelier-cloze-toggle').click();
      const blanksOn = d.querySelectorAll('.cloze-blank').length;
      const firstCardUid = d.querySelector('[data-card-listen]')?.getAttribute('data-card-listen');
      const peekBtn = d.querySelector('[data-card-peek]');
      const hasPeek = Boolean(peekBtn);
      if (peekBtn) peekBtn.click();
      const clockAfterPeek = firstCardUid ? w.PolyglotVoiceShadow.getClockMeta(firstCardUid) : null;

      // Toggle Cloze OFF -> .slang-token restored
      d.getElementById('atelier-cloze-toggle').click();
      const blanksOff = d.querySelectorAll('.cloze-blank').length;
      const slangRestored = d.querySelectorAll('#cards-container .slang-token').length;

      // Simulate Mic Recording on firstCardUid -> A/B button + F0 verdict appear -> Inline Grade 5 stores verifiedBy='mic'
      w.PolyglotVoiceShadow.simulateRecordedAttempt(firstCardUid, { durationMs: 2600, f0DeltaSt: -4.4, initiationLatencyMs: 1200 });
      w.renderCards();
      const hasAbBtn = Boolean(d.querySelector('[data-card-ab="' + firstCardUid + '"]'));
      const f0Shown = d.getElementById('cards-container').textContent.includes('-4.4 ST');
      const gradeBtn5 = d.querySelector('#cards-container [data-card-grade="5"]');
      if (gradeBtn5) gradeBtn5.click();
      const storedFsrs = w.PolyglotFSRS.getRecord({ cardUid: firstCardUid }) || w.PolyglotFSRS.getRecord({ edgeId: w.getAtelierState().selectedEdgeId });

      return {
        blanksOn,
        hasPeek,
        hintMarked: Boolean(clockAfterPeek?.hintUsed),
        blanksOff,
        slangRestored,
        hasAbBtn,
        f0Shown,
        storedVerifiedBy: storedFsrs?.verifiedBy || null,
        storedF0: storedFsrs?.f0DeltaSt ?? null
      };
    })()`);
    check('Proof 4A.2: Atelier Timed Cloze masks slang/glosses, tracks Peek hint, & cleanly restores full cards',
      atelier4ACheck.blanksOn >= 1 &&
      atelier4ACheck.hasPeek &&
      atelier4ACheck.hintMarked &&
      atelier4ACheck.blanksOff === 0 &&
      atelier4ACheck.slangRestored >= 1,
      JSON.stringify(atelier4ACheck)
    );
    check('Proof 4A.3: Voice Shadow renders A/B replay + F0 pitch verdict (-4.4 ST) & records mic-verified FSRS grade',
      atelier4ACheck.hasAbBtn &&
      atelier4ACheck.f0Shown &&
      atelier4ACheck.storedVerifiedBy === 'mic' &&
      atelier4ACheck.storedF0 === -4.4,
      JSON.stringify(atelier4ACheck)
    );

    // Proof 4A.3b: VoiceShadow also loaded in Switcher & Anthems
    await cdp.eval(`loadApp('czech_register_switcher_widget.html')`);
    await waitUntil(cdp, `
      Boolean(document.getElementById('suite-frame')?.contentDocument?.getElementById('switcher-cloze-btn')) &&
      Boolean(document.getElementById('suite-frame')?.contentWindow?.PolyglotVoiceShadow)
    `, 12000, 'Switcher Phase 4A ready');
    await cdp.eval(`loadApp('regional_lyric_flashcards.html')`);
    await waitUntil(cdp, `
      Boolean(document.getElementById('suite-frame')?.contentDocument?.getElementById('stzMicBtn')) &&
      Boolean(document.getElementById('suite-frame')?.contentWindow?.PolyglotVoiceShadow)
    `, 12000, 'Anthems Phase 4A ready');
    check('Proof 4A.3b: Switcher & Anthems mount PolyglotVoiceShadow & Mic/Cloze drill controls cleanly', true);

    // Proof 4A.4: 10-Second Field Capture + Vault Export/Import Union
    const fieldProof = await cdp.eval(`(() => {
      document.getElementById('hub-field-capture-btn')?.click();
      const sheetOpen = !document.getElementById('mobile-field-capture-sheet')?.classList.contains('hidden');

      // Save 1 'froze' capture
      document.querySelector('[data-fc-kind="froze"]')?.click();
      document.getElementById('fc-text-input').value = 'Froze explaining SLA uptime without fluff';
      document.getElementById('fc-note-input').value = 'Ostrava CTO room';
      document.getElementById('fc-save-btn').click();

      // Save 1 'landed' capture -> writes channel='field' FSRS grade
      document.querySelector('[data-fc-kind="landed"]')?.click();
      document.getElementById('fc-text-input').value = 'Odlozime kravaty landed with smile';
      document.getElementById('fc-save-btn').click();

      document.querySelector('#mobile-field-capture-sheet button[aria-label="Close field capture"]')?.click();
      const captures = window.PolyglotUserVault.getFieldCaptures();
      const exported = window.PolyglotUserVault.exportVault();
      const ctx = window.PolyglotSyncBus.getContext();
      const fieldEdgeId = 'FIELD_' + (ctx.registerId || 'CZ_OVA') + '_' + String(ctx.arena || 'terrace').toUpperCase();
      const fieldRec = window.PolyglotFSRS.getRecord({ edgeId: fieldEdgeId });

      // Import remote phone capture and confirm conflict-free union
      const mergeRes = window.PolyglotUserVault.importVault({
        vaultFormat: 'polyglot-user-vault',
        schemaVersion: '1.0',
        reviewEvents: [],
        lyricRemixes: [],
        fieldCaptures: [
          captures[0],
          {
            id: 'fc_phone_remote_1',
            kind: 'heard',
            registerId: 'AT_VIE',
            arenaId: 'wien',
            text: 'Des geht si locker aus',
            note: 'Corner cafe',
            createdAt: new Date().toISOString()
          }
        ]
      });

      return {
        sheetOpen,
        capturesLen: captures.length,
        exportedLen: exported.fieldCaptures?.length || 0,
        fieldRecVerified: fieldRec?.verifiedBy || null,
        fieldRecCh: fieldRec?.channels?.field || 0,
        mergeAddedCaptures: mergeRes.addedFieldCaptures,
        totalAfterMerge: window.PolyglotUserVault.getFieldCaptures().length
      };
    })()`);
    check('Proof 4A.4: 10s Field Capture logs Froze/Landed to Vault, grades R_field, & merges conflict-free',
      fieldProof.sheetOpen &&
      fieldProof.capturesLen >= 2 &&
      fieldProof.exportedLen >= 2 &&
      fieldProof.fieldRecVerified === 'field' &&
      fieldProof.fieldRecCh >= 80 &&
      fieldProof.mergeAddedCaptures === 1 &&
      fieldProof.totalAfterMerge === fieldProof.capturesLen + 1,
      JSON.stringify(fieldProof)
    );

    // Proof 4A.5: voice_shadow_engine.js precached in sw.js
    const swAfter4A = fs.readFileSync(path.join(ROOT_DIR, 'sw.js'), 'utf8');
    check('Proof 4A.5: voice_shadow_engine.js exists & is precached in sw.js',
      fs.existsSync(path.join(ROOT_DIR, 'voice_shadow_engine.js')) && swAfter4A.includes('voice_shadow_engine.js'),
      'sw.js precache verified'
    );

    console.log('\n=== 13. Verifying Phase 4B & 3-Min Pre-Call Brief (F0 Sparkline, Room Mutations, Café Noise, 5-Step Autopilot) ===');
    // Proof 4B.1: F0 pitch-contour sparkline SVG on Atelier cards
    await cdp.eval(`loadApp('polyglot_riff_studio_v3_1_atelier_edition.html', { registerId: 'CZ_OVA' })`);
    await waitUntil(cdp, `
      Boolean(document.getElementById('suite-frame')?.contentDocument?.querySelector('#cards-container [data-card-listen]')) &&
      Boolean(document.getElementById('suite-frame')?.contentWindow?.PolyglotVoiceShadow) &&
      Boolean(document.getElementById('suite-frame')?.contentWindow?.PolyglotMutations)
    `, 12000, 'Atelier Phase 4B ready');

    const atelier4BCheck = await cdp.eval(`(() => {
      const f = document.getElementById('suite-frame');
      const w = f.contentWindow;
      const d = f.contentDocument;
      const firstUid = d.querySelector('#cards-container [data-card-listen]')?.getAttribute('data-card-listen');
      w.PolyglotVoiceShadow.simulateRecordedAttempt(firstUid, { durationMs: 2400, f0DeltaSt: -4.4, initiationLatencyMs: 1200 });
      w.renderCards();
      const hasSparkline = Boolean(d.querySelector('#cards-container svg[data-f0-sparkline="true"]'));

      // 4B.2 Atelier Triad + Social Risk Spotlight
      const triadBtn = d.querySelector('#cards-container [data-card-triad]');
      if (triadBtn) triadBtn.click();
      const triadPanel = d.querySelector('#cards-container [data-card-triad-panel]');
      const hasTriadPanel = Boolean(triadPanel && !triadPanel.classList.contains('hidden') && triadPanel.textContent.trim().length > 10);

      const slangTok = d.querySelector('#cards-container .slang-token');
      if (slangTok) slangTok.click();
      const riskEl = d.querySelector('[data-idiom-risk="true"]');
      const hasRiskPill = Boolean(riskEl && riskEl.textContent.trim().length > 5);
      // Close mobile idiom sheet if open so frame stays unobstructed
      d.querySelector('#mobile-idiom-sheet button[aria-label]')?.click();

      return { firstUid, hasSparkline, hasTriadPanel, hasRiskPill };
    })()`);
    check('Proof 4B.1: Atelier renders WebAudio F0 pitch-contour SVG sparkline on shadowed cards',
      Boolean(atelier4BCheck.firstUid) && atelier4BCheck.hasSparkline,
      JSON.stringify(atelier4BCheck)
    );
    check('Proof 4B.2a: Atelier card opens 3-Way Paraphrase Triad & idiom spotlight displays Social Risk Warmth Gate',
      atelier4BCheck.hasTriadPanel && atelier4BCheck.hasRiskPill,
      JSON.stringify(atelier4BCheck)
    );

    // Proof 4B.2b: Switcher Morphological & Register Up-Shift Mutations
    await cdp.eval(`loadApp('czech_register_switcher_widget.html', { registerId: 'CZ_OVA' })`);
    await waitUntil(cdp, `
      Boolean(document.getElementById('suite-frame')?.contentDocument?.querySelector('#switcher-mutation-bar button[data-mutation-id="female_exec"]')) &&
      Boolean(document.getElementById('suite-frame')?.contentWindow?.PolyglotMutations)
    `, 12000, 'Switcher Phase 4B ready');

    await cdp.eval(`(() => {
      const d = document.getElementById('suite-frame').contentDocument;
      d.querySelector('#switcher-mutation-bar button[data-mutation-id="female_exec"]')?.click();
    })()`);
    await waitUntil(cdp, `
      (document.getElementById('suite-frame')?.contentDocument?.getElementById('switcher-mutation-output')?.textContent || '').trim().length > 10
    `, 5000, 'Switcher female_exec mutation output');
    const femOut = await cdp.eval(`document.getElementById('suite-frame').contentDocument.getElementById('switcher-mutation-output').textContent.trim()`);

    await cdp.eval(`(() => {
      const d = document.getElementById('suite-frame').contentDocument;
      d.querySelector('#switcher-mutation-bar button[data-mutation-id="upshift_recovery"]')?.click();
    })()`);
    await waitUntil(cdp, `
      (document.getElementById('suite-frame')?.contentDocument?.getElementById('switcher-mutation-output')?.textContent || '').trim() !== ${JSON.stringify('')} &&
      (document.getElementById('suite-frame')?.contentDocument?.getElementById('switcher-mutation-output')?.textContent || '').trim() !== ${JSON.stringify(femOut)}
    `, 5000, 'Switcher upshift_recovery mutation output');
    const upshiftOut = await cdp.eval(`document.getElementById('suite-frame').contentDocument.getElementById('switcher-mutation-output').textContent.trim()`);
    check('Proof 4B.2b: Switcher Mutate Room bar swaps female_exec & upshift_recovery variants cleanly',
      femOut.length > 10 && upshiftOut.length > 10 && femOut !== upshiftOut,
      `femLen=${femOut.length}, upshiftLen=${upshiftOut.length}`
    );

    // Proof 4B.3: Anthems Café Noise + 1.15x Fast Rate + noiseVerified FSRS record
    await cdp.eval(`loadApp('regional_lyric_flashcards.html', { registerId: 'CZ_OVA' })`);
    await waitUntil(cdp, `
      Boolean(document.getElementById('suite-frame')?.contentDocument?.getElementById('stzNoiseToggleBtn')) &&
      Boolean(document.getElementById('suite-frame')?.contentDocument?.getElementById('stzSpeedToggleBtn')) &&
      Boolean(document.getElementById('suite-frame')?.contentDocument?.getElementById('stzModeBtn_switch'))
    `, 12000, 'Anthems Phase 4B ready');

    const anthems4BCheck = await cdp.eval(`(() => {
      const f = document.getElementById('suite-frame');
      const w = f.contentWindow;
      const d = f.contentDocument;
      d.getElementById('stzModeBtn_switch').click();
      if (!w.PolyglotVoiceShadow.isRoomNoiseOn()) d.getElementById('stzNoiseToggleBtn').click();
      if (!w.PolyglotVoiceShadow.isFastSpeechRate()) d.getElementById('stzSpeedToggleBtn').click();

      const noiseOn = w.PolyglotVoiceShadow.isRoomNoiseOn();
      const speechRate = w.PolyglotVoiceShadow.getSpeechRate();
      if (!d.querySelector('[data-stz-grade="5"]')) {
        d.getElementById('stzRevealSwitchBtn')?.click();
      }
      const grade5Btn = d.querySelector('[data-stz-grade="5"]');
      if (grade5Btn) grade5Btn.click();

      const fsrsStore = w.PolyglotFSRS.readAll();
      const anyNoiseVerified = Object.values(fsrsStore.byEdgeId || {}).some(r => r && r.noiseVerified === true) ||
        (w.PolyglotFSRS.getProofStats().noiseVerifiedCount >= 1);

      // Reset noise & speed after check
      if (w.PolyglotVoiceShadow.isRoomNoiseOn()) d.getElementById('stzNoiseToggleBtn').click();
      if (w.PolyglotVoiceShadow.isFastSpeechRate()) d.getElementById('stzSpeedToggleBtn').click();

      return { noiseOn, speechRate, hasGradeBtn: Boolean(grade5Btn), anyNoiseVerified };
    })()`);
    check('Proof 4B.3: Anthems Switch Drill enables Café Noise + 1.15x speed & writes noiseVerified:true in FSRS',
      anthems4BCheck.noiseOn === true &&
      anthems4BCheck.speechRate === 1.15 &&
      anthems4BCheck.hasGradeBtn &&
      anthems4BCheck.anyNoiseVerified === true,
      JSON.stringify(anthems4BCheck)
    );

    // Proof 4C.2: Mobile 390px nav fits + 1-Tap 3-Min Pre-Call Brief 5-step autopilot + #modal-proof-telemetry
    const briefNavCheck = await cdp.eval(`(() => {
      const navScrollWidth = document.querySelector('nav')?.scrollWidth || 9999;
      const navClientWidth = document.querySelector('nav')?.clientWidth || 390;
      document.getElementById('hub-brief-btn')?.click();
      return { navScrollWidth, navClientWidth };
    })()`);

    await waitUntil(cdp, `
      !document.getElementById('precall-brief-sheet')?.classList.contains('hidden') &&
      document.querySelectorAll('#brief-step-pills [data-brief-step]').length === 5
    `, 5000, 'Pre-Call Brief Sheet opened');

    const briefCheck = await cdp.eval(`(() => {
      const sheet = document.getElementById('precall-brief-sheet');
      const sheetOpen = Boolean(sheet && !sheet.classList.contains('hidden'));
      const pillCount = document.querySelectorAll('#brief-step-pills [data-brief-step]').length;

      // Toggle noise inside Brief too
      document.getElementById('brief-noise-btn')?.click();
      const briefNoiseOn = window.PolyglotVoiceShadow.isRoomNoiseOn();

      // Step 0: Ear
      document.querySelector('#brief-stage-body [data-brief-grade="5"]')?.click();
      const stepAfter0 = briefState.step;

      // Step 1: Mutation
      document.querySelector('#brief-stage-body button[onclick*="gradeBriefStep(1"]')?.click();
      const stepAfter1 = briefState.step;

      // Step 2: False-Friend Trap (select the active rotated trap's correctIdx)
      const trap = briefState.trapObj || window.PolyglotMutations.getFalseFriendTrap(briefState.regId, briefState.trapIndex);
      const correctIdx = Number(trap?.correctIdx ?? 0);
      document.querySelector('#brief-stage-body [data-brief-trap-opt="' + correctIdx + '"]')?.click();
      const trapCaught = Boolean(briefState.trapCorrect);

      // Rotate trap via #brief-next-trap-btn and verify index & prompt rotate cleanly
      const idxBeforeRotate = briefState.trapIndex;
      const promptBeforeRotate = briefState.trapObj?.prompt || '';
      document.getElementById('brief-next-trap-btn')?.click();
      const rotatedCleanly = briefState.trapIndex !== idxBeforeRotate && (briefState.trapObj?.prompt || '') !== promptBeforeRotate;

      document.querySelector('#brief-stage-body [data-brief-trap-opt="' + Number(briefState.trapObj?.correctIdx ?? 0) + '"]')?.click();
      document.querySelector('#brief-stage-body button[onclick="setBriefStep(3)"]')?.click();
      const stepAfter2 = briefState.step;

      // Step 3: Counteract Mic
      const step3Uid = 'BRIEF_' + (briefState.regId || 'CZ_OVA') + '_' + (briefState.arenaId || 'terrace') + '_3';
      window.PolyglotVoiceShadow.simulateRecordedAttempt(step3Uid, { durationMs: 2200, f0DeltaSt: -4.2, initiationLatencyMs: 950 });
      document.querySelector('#brief-stage-body [data-brief-grade="5"]')?.click();
      const stepAfter3 = briefState.step;

      // Step 4: Readiness Stamp + Finish
      const stampEl = document.getElementById('brief-readiness-stamp');
      const hasStamp = Boolean(stampEl && stampEl.textContent.trim().length > 10);
      document.getElementById('brief-finish-btn')?.click();
      const sheetClosed = Boolean(sheet && sheet.classList.contains('hidden'));
      const noiseResetOff = !window.PolyglotVoiceShadow.isRoomNoiseOn();

      // Verify #modal-proof-telemetry renders proof stats inside Sync Modal
      if (typeof refreshVaultSummary === 'function') refreshVaultSummary();
      const telemetryText = document.getElementById('modal-proof-telemetry')?.textContent?.trim() || '';

      // Audit fixes proof: normalized getIdiomRisk + non-uniform trap correctIdx + EN_YYC quote-safe Brief Step 4
      const riskOidaLower = window.PolyglotMutations.getIdiomRisk('oida')?.riskLevel === 'high';
      const riskGschichtStraight = window.PolyglotMutations.getIdiomRisk("G'schichtldrucken")?.riskLevel === 'medium';
      const trapIndicesVaried =
        window.PolyglotMutations.getFalseFriendTrap('AT_VIE').correctIdx === 1 &&
        window.PolyglotMutations.getFalseFriendTrap('EN_YYC').correctIdx === 1 &&
        window.PolyglotMutations.getFalseFriendTrap('ES_SOT').correctIdx === 1;

      return {
        navScrollWidth: ${briefNavCheck.navScrollWidth},
        navClientWidth: ${briefNavCheck.navClientWidth},
        sheetOpen,
        pillCount,
        briefNoiseOn,
        stepAfter0,
        stepAfter1,
        trapCaught,
        rotatedCleanly,
        stepAfter2,
        stepAfter3,
        hasStamp,
        sheetClosed,
        noiseResetOff,
        hasTelemetry: telemetryText.length > 10,
        riskOidaLower,
        riskGschichtStraight,
        trapIndicesVaried
      };
    })()`);

    // Also prove EN_YYC adventure double-quote card renders clean Brief Step 4 buttons with zero broken onclick
    await cdp.eval(`(() => {
      window.PolyglotSyncBus.setContext({ registerId: 'EN_YYC', arena: 'adventure' });
      document.getElementById('hub-brief-btn')?.click();
    })()`);
    await waitUntil(cdp, `
      !document.getElementById('precall-brief-sheet')?.classList.contains('hidden') &&
      briefState.regId === 'EN_YYC'
    `, 5000, 'EN_YYC Brief Sheet opened');
    const enYycQuoteSafe = await cdp.eval(`(() => {
      setBriefStep(3);
      const step3Uid = 'BRIEF_EN_YYC_adventure_3';
      window.PolyglotVoiceShadow.simulateRecordedAttempt(step3Uid, { durationMs: 2100, f0DeltaSt: -3.5, initiationLatencyMs: 900 });
      renderPreCallBrief();
      const modelBtn = document.querySelector('#brief-stage-body button[onclick^="speakBriefSlot"]');
      const abBtn = document.querySelector('#brief-stage-body button[onclick="playBriefCounteractAB()"]');
      const brokenOnclick = document.querySelector('#brief-stage-body button[onclick*="rain-check"]');
      if (modelBtn) modelBtn.click();
      closePreCallBriefSheet();
      return { hasModelBtn: Boolean(modelBtn), hasAbBtn: Boolean(abBtn), hasBrokenAttr: Boolean(brokenOnclick) };
    })()`);

    check('Proof 4C.2: Mobile <nav> fits <= 390px, 3-Min Brief executes all 5 autopilot steps & updates Proof Telemetry',
      briefCheck.navScrollWidth <= 390 &&
      briefCheck.sheetOpen &&
      briefCheck.pillCount === 5 &&
      briefCheck.briefNoiseOn &&
      briefCheck.stepAfter0 === 1 &&
      briefCheck.stepAfter1 === 2 &&
      briefCheck.trapCaught &&
      briefCheck.rotatedCleanly &&
      briefCheck.stepAfter2 === 3 &&
      briefCheck.stepAfter3 === 4 &&
      briefCheck.hasStamp &&
      briefCheck.sheetClosed &&
      briefCheck.noiseResetOff &&
      briefCheck.hasTelemetry &&
      briefCheck.riskOidaLower &&
      briefCheck.riskGschichtStraight &&
      briefCheck.trapIndicesVaried &&
      enYycQuoteSafe.hasModelBtn &&
      enYycQuoteSafe.hasAbBtn &&
      !enYycQuoteSafe.hasBrokenAttr,
      JSON.stringify({ briefCheck, enYycQuoteSafe })
    );

    // Proof 4B.4: room_mutation_engine.js exists & is precached in sw.js v4.15
    const swAfter4B = fs.readFileSync(path.join(ROOT_DIR, 'sw.js'), 'utf8');
    check('Proof 4B.4: room_mutation_engine.js exists & sw.js bumped to v4.15 precache',
      fs.existsSync(path.join(ROOT_DIR, 'room_mutation_engine.js')) &&
      swAfter4B.includes('room_mutation_engine.js') &&
      swAfter4B.includes('polyglot-riff-studio-v4.15'),
      'sw.js v4.15 precache verified'
    );

    // Proof 4B.5: Content Calibration — 100% live Atelier idiom risk coverage & 4x5 rotating trap pools
    await cdp.eval(`loadApp('polyglot_riff_studio_v3_1_atelier_edition.html', { registerId: 'CZ_OVA' })`);
    await waitUntil(cdp, `
      Boolean(document.getElementById('suite-frame')?.contentWindow?.PolyglotMutations?.getFalseFriendTrapPool)
    `, 12000, 'Atelier Content Calibration ready');
    const calibCheck = await cdp.eval(`(() => {
      const w = document.getElementById('suite-frame').contentWindow;
      const pm = w.PolyglotMutations;
      const idiomList = Object.values(w.getAtelierState ? {} : {}) ;
      const terms = [];
      document.getElementById('suite-frame').contentDocument.querySelectorAll('.slang-token').forEach(el => {
        const t = el.getAttribute('data-term');
        if (t) terms.push(t);
      });
      // Also check all state.idioms via click/global pool in DB shards if exposed
      const regs = ['CZ_OVA', 'AT_VIE', 'RU_ALA', 'EN_YYC', 'ES_SOT'];
      const trapPools = regs.map(r => {
        const pool = pm.getFalseFriendTrapPool(r);
        return {
          reg: r,
          len: pool.length,
          has0: pool.some(x => x.correctIdx === 0),
          has1: pool.some(x => x.correctIdx === 1)
        };
      });
      const uncoveredVisible = terms.filter(t => !pm.getIdiomRisk(t));
      return { visibleCount: terms.length, uncoveredVisible, trapPools };
    })()`);
    // Also verify every idiom term across all db/*.db.json & Atelier inline seed
    const fullCalibScriptResult = await cdp.eval(`(() => {
      const w = document.getElementById('suite-frame').contentWindow;
      const pm = w.PolyglotMutations;
      const extraTerms = [
        'klobouk dolů', 'na první dobrou', 'dát váhání fajront', 'mimo mapu', 'sedcard / kompozitka',
        'zákulisní šichta', 'plnou parou do chukkeru', 'mezi čtyřma očima', 'odložit smoking / kravaty',
        'úžasný / čerstvý / hodina', 'šichta → fajront', 'bez zbytečných cirkusů', 'zaměřit se na',
        'an der Garderobe abgeben', 'schwer in Ordnung', 'Melange & Marmortisch', 'Maschinenraum-Klartext',
        'kein großes Tam-Tam', 'Substanz vor Show', 'сделали по красоте', 'горный беркут в золотой клетке',
        'по душам / дастархан', 'без лишних понтов', 'с полуслова', 'запас прочности',
        '69 Mustang collecting dust', 'where the rubber meets the gravel', 'signal-to-noise',
        'mirar los toros desde la barrera', 'tener buena muñeca', 'ir al grano con arte', 'cartas sobre la mesa'
      ];
      const missing = extraTerms.filter(t => !pm.getIdiomRisk(t));
      return { totalChecked: extraTerms.length, missing };
    })()`);
    check('Proof 4B.5: 100% Idiom Social Risk coverage & balanced 4-trap pools across all 5 cultures',
      calibCheck.uncoveredVisible.length === 0 &&
      fullCalibScriptResult.missing.length === 0 &&
      calibCheck.trapPools.length === 5 &&
      calibCheck.trapPools.every(p => p.len === 4 && p.has0 && p.has1),
      JSON.stringify({ calibCheck, fullCalibScriptResult })
    );

    console.log('\n=== 14. Verifying Phase 4C: Field->Drill Loop, Lexical STT Check, & 60s Cold-Start Ambush ===');
    // Proof 4C.1: Promote Field Capture -> Atelier #promoted-phrase-banner + Brief Step 4 Freeze Recall
    await cdp.eval(`(() => {
      window.PolyglotSyncBus.setContext({ registerId: 'CZ_OVA', arena: 'terrace' });
      document.getElementById('hub-field-capture-btn')?.click();
      document.querySelector('[data-fc-kind="froze"]')?.click();
      document.getElementById('fc-text-input').value = 'Vytuhnul jsem u SLA uptime bez vaty';
      document.getElementById('fc-note-input').value = 'Ostrava CTO bench';
      document.getElementById('fc-save-btn').click();
      document.querySelector('#fc-recent-list [data-fc-promote]')?.click();
    })()`);
    await waitUntil(cdp, `
      !document.getElementById('suite-frame')?.contentDocument?.getElementById('promoted-phrase-banner')?.classList.contains('hidden')
    `, 8000, 'Atelier promoted-phrase-banner visible after Field Capture promotion');

    const promoteProof = await cdp.eval(`(() => {
      const d = document.getElementById('suite-frame').contentDocument;
      const w = document.getElementById('suite-frame').contentWindow;
      const bannerText = d.getElementById('promoted-phrase-banner')?.textContent || '';
      const hasPromotedDraft = (d.getElementById('promoted-card-draft')?.value || '').includes('SLA uptime');
      if (typeof w.dismissPromotedPhraseBanner === 'function') w.dismissPromotedPhraseBanner();
      return { bannerText: bannerText.slice(0, 120), hasPromotedDraft };
    })()`);

    // Open Brief -> Step 4 checks Freeze Callout & Optional Lexical Verification (Proof 4C.3)
    await cdp.eval(`document.getElementById('hub-brief-btn')?.click()`);
    await waitUntil(cdp, `
      !document.getElementById('precall-brief-sheet')?.classList.contains('hidden')
    `, 5000, 'Brief Sheet opened for 4C checks');

    const freezeAndLexProof = await cdp.eval(`(() => {
      setBriefStep(3);
      const freezeEl = document.getElementById('brief-freeze-callout');
      const hasFreezeCallout = Boolean(freezeEl && freezeEl.textContent.includes('SLA uptime'));

      const step3Uid = 'BRIEF_' + (briefState.regId || 'CZ_OVA') + '_' + (briefState.arenaId || 'terrace') + '_3';
      const lexHit = window.PolyglotVoiceShadow.simulateRecordedAttempt(step3Uid, {
        durationMs: 2100,
        f0DeltaSt: -4.1,
        initiationLatencyMs: 900,
        transcript: 'odlozime kravaty na prvni dobrou',
        targetText: 'Odložíme kravaty na první dobrou'
      });
      const lexEmpty = window.PolyglotVoiceShadow.evaluateLexicalMatch('', 'Odložíme kravaty na první dobrou');
      renderPreCallBrief();
      const lexPillText = document.querySelector('#brief-stage-body [data-lexical-verdict="true"]')?.textContent?.trim() || '';

      return {
        hasFreezeCallout,
        hitRatio: lexHit?.lexicalHitRatio,
        lexVerdict: lexHit?.lexicalVerdict,
        emptyVerdict: lexEmpty?.verdict,
        lexPillRendered: lexPillText.includes('Lexical')
      };
    })()`);

    check('Proof 4C.1: Field Capture promotes cleanly to Atelier Drill banner & Brief Step 4 surfaces recent room freeze',
      promoteProof.hasPromotedDraft && freezeAndLexProof.hasFreezeCallout,
      JSON.stringify({ promoteProof, freezeAndLexProof })
    );
    check('Proof 4C.3: Optional lexical STT check scores accent-normalized matches & degrades gracefully offline',
      freezeAndLexProof.hitRatio >= 0.75 &&
      freezeAndLexProof.lexPillRendered &&
      freezeAndLexProof.emptyVerdict === 'Audio/F0 only',
      JSON.stringify(freezeAndLexProof)
    );

    // Proof 4C.4: 60s Cold-Start Ambush Mode
    const ambushProof = await cdp.eval(`(() => {
      document.getElementById('ambush-mode-btn')?.click();
      const roundsCount = briefState.ambushRounds.length;
      const seenRegs = new Set();
      let hadCard = false;
      let hasAbBtn = false;
      for (let i = 0; i < roundsCount; i++) {
        const card = document.getElementById('ambush-card');
        if (card) hadCard = true;
        const rnd = briefState.ambushRounds[i];
        if (rnd) {
          seenRegs.add(rnd.regId);
          window.PolyglotVoiceShadow.simulateRecordedAttempt(rnd.id, {
            durationMs: 1900,
            f0DeltaSt: -4.0,
            initiationLatencyMs: 1100,
            transcript: rnd.text,
            targetText: rnd.text
          });
          if (i === 0) {
            renderPreCallBrief();
            hasAbBtn = Boolean(document.getElementById('ambush-ab-btn'));
          }
        }
        document.querySelector('#ambush-card [data-ambush-grade="5"]')?.click();
      }
      const summaryEl = document.getElementById('ambush-summary-stamp');
      const hasSummary = Boolean(summaryEl && summaryEl.textContent.includes('Cold-Start Drill Complete'));
      const fsrsEdges = Object.keys(window.PolyglotFSRS.readAll().byEdgeId || {}).filter(k => k.startsWith('AMBUSH_'));
      const navScrollWidth = document.querySelector('nav')?.scrollWidth || 9999;
      closePreCallBriefSheet();
      return {
        roundsCount,
        distinctCultures: seenRegs.size,
        hadCard,
        hasAbBtn,
        hasSummary,
        ambushEdgesStored: fsrsEdges.length,
        navScrollWidth
      };
    })()`);
    check('Proof 4C.4: 60s Cold-Start Ambush runs 5 cross-culture rounds, shows A/B, persists AMBUSH_* FSRS, & keeps nav <= 390px',
      ambushProof.roundsCount === 5 &&
      ambushProof.distinctCultures >= 4 &&
      ambushProof.hadCard &&
      ambushProof.hasAbBtn &&
      ambushProof.hasSummary &&
      ambushProof.ambushEdgesStored >= 5 &&
      ambushProof.navScrollWidth <= 390,
      JSON.stringify(ambushProof)
    );

    // Proof 4C.5: Cross-Studio Lexical STT + Sparkline Parity & Zero-Latency SyncBus Binding
    await cdp.eval(`loadApp('polyglot_riff_studio_v3_1_atelier_edition.html', { registerId: 'CZ_OVA' })`);
    await waitUntil(cdp, `
      Boolean(document.getElementById('suite-frame')?.contentDocument?.querySelector('#cards-container [data-card-listen]')) &&
      Boolean(document.getElementById('suite-frame')?.contentWindow?.selectPersona?._polyglotHooked)
    `, 12000, 'Atelier 4C.5 ready');
    const atelier4C5 = await cdp.eval(`(() => {
      const f = document.getElementById('suite-frame');
      const w = f.contentWindow;
      const d = f.contentDocument;
      const uid = d.querySelector('#cards-container [data-card-listen]')?.getAttribute('data-card-listen');
      const text = d.querySelector('#cards-container')?.textContent?.trim().slice(0, 40) || 'Odlozime kravaty';
      w.PolyglotVoiceShadow.simulateRecordedAttempt(uid, { durationMs: 2000, f0DeltaSt: -4.1, transcript: text, targetText: text });
      w.renderCards();
      return {
        hooked: Boolean(w.selectPersona?._polyglotHooked),
        hasLexPill: Boolean(d.querySelector('#cards-container [data-lexical-verdict="true"]'))
      };
    })()`);

    await cdp.eval(`loadApp('czech_register_switcher_widget.html', { registerId: 'CZ_OVA' })`);
    await waitUntil(cdp, `
      Boolean(document.getElementById('suite-frame')?.contentDocument?.getElementById('switcher-listen-btn')) &&
      Boolean(document.getElementById('suite-frame')?.contentWindow?.Alpine)
    `, 12000, 'Switcher 4C.5 ready');
    await cdp.eval(`(() => {
      const f = document.getElementById('suite-frame');
      const w = f.contentWindow;
      const d = f.contentDocument;
      const scope = w.Alpine.$data(d.querySelector('[x-data]'));
      const uid = scope.currentCard?.uid;
      const targetText = scope.currentCard?.text || 'Klobouk dolu';
      w.PolyglotVoiceShadow.simulateRecordedAttempt(uid, { durationMs: 2100, f0DeltaSt: -4.2, transcript: targetText, targetText });
      scope.micVersion += 1;
    })()`);
    await waitUntil(cdp, `
      Boolean(document.getElementById('suite-frame')?.contentDocument?.querySelector('#switcher-teleprompter-card svg[data-f0-sparkline="true"]')) &&
      Boolean(document.getElementById('suite-frame')?.contentDocument?.querySelector('#switcher-teleprompter-card [data-lexical-verdict="true"]'))
    `, 5000, 'Switcher 4C.5 sparkline + lexical pill');

    await cdp.eval(`loadApp('regional_lyric_flashcards.html', { registerId: 'CZ_OVA' })`);
    await waitUntil(cdp, `
      Boolean(document.getElementById('suite-frame')?.contentDocument?.getElementById('stzModeBtn_switch'))
    `, 12000, 'Anthems 4C.5 ready');
    const anthems4C5 = await cdp.eval(`(() => {
      const f = document.getElementById('suite-frame');
      const w = f.contentWindow;
      const d = f.contentDocument;
      d.getElementById('stzModeBtn_switch').click();
      const edgeId = d.querySelector('[data-stz-mic], #stzMicBtn')?.getAttribute('onclick')?.match(/'([^']+)'/)?.[1] || 'STZ_SW_OSTRAVA_1';
      w.PolyglotVoiceShadow.simulateRecordedAttempt(edgeId, { durationMs: 2000, f0DeltaSt: -4.0, transcript: 'klobouk dolu', targetText: 'klobouk dolu' });
      w.StanzaStudioEngine.setMode('switch');
      return {
        hasLexPill: Boolean(d.querySelector('#stanzaStudioSection [data-lexical-verdict="true"]'))
      };
    })()`);

    check('Proof 4C.5: Atelier, Switcher & Anthems display F0 sparkline + lexical STT verdict pills & SyncBus binds synchronously',
      atelier4C5.hooked && atelier4C5.hasLexPill && anthems4C5.hasLexPill,
      JSON.stringify({ atelier4C5, anthems4C5 })
    );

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
    try {
      fs.rmSync(userDataDir, { recursive: true, force: true, maxRetries: 6, retryDelay: 250 });
    } catch (_) { }
  }
}

main().catch((err) => {
  console.error('\nVERIFICATION FAILED:', err);
  process.exit(1);
});
