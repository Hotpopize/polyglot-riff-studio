/**
 * Polyglot Voice Shadow & Latency Engine (Phase 4A)
 * - Per-card / per-edge initiation latency clock & peek/hint tracking
 * - Offline Android-Chrome-safe MediaRecorder + WebAudio F0 pitch-drop estimator
 * - Instant A/B Self-Playback (Native Audio / TTS -> User Recording)
 */
(function (global) {
  'use strict';

  const LANG_BCP47 = {
    CZ_OVA: 'cs-CZ',
    AT_VIE: 'de-AT',
    RU_ALA: 'ru-RU',
    EN_YYC: 'en-CA',
    ES_SOT: 'es-ES'
  };

  function tokenizeLexical(text) {
    const clean = String(text || '')
      .replace(/<[^>]+>/g, ' ')
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
      .trim();
    if (!clean) return [];
    return clean.split(/\s+/).filter(w => w.length >= 2);
  }

  function foldOrthography(word) {
    return String(word || '')
      .replace(/ß/g, 'ss')
      .replace(/ё/g, 'е')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  }

  function evaluateLexicalMatch(transcript, targetText) {
    const targetTokens = Array.from(new Set(tokenizeLexical(targetText)));
    const cleanTranscript = String(transcript || '').trim();
    if (!cleanTranscript || !targetTokens.length) {
      return {
        transcript: cleanTranscript,
        matchedCount: 0,
        totalCount: targetTokens.length,
        hitRatio: null,
        verdict: 'Audio/F0 only'
      };
    }
    const spokenRaw = new Set(tokenizeLexical(cleanTranscript));
    const spokenFolded = new Set(Array.from(spokenRaw).map(foldOrthography));
    let matchedCount = 0;
    for (const tok of targetTokens) {
      if (spokenRaw.has(tok) || spokenFolded.has(foldOrthography(tok))) {
        matchedCount += 1;
      }
    }
    const hitRatio = Number((matchedCount / targetTokens.length).toFixed(2));
    return {
      transcript: cleanTranscript,
      matchedCount,
      totalCount: targetTokens.length,
      hitRatio,
      verdict: `Lexical ${Math.round(hitRatio * 100)}% (${matchedCount}/${targetTokens.length})`
    };
  }

  const clocks = new Map();
  const recordings = new Map();

  let activeRecState = null;
  let sharedAudioCtx = null;

  function nowMs() {
    if (global.performance && typeof global.performance.now === 'function') {
      return global.performance.now();
    }
    return Date.now();
  }

  function ensureClock(key) {
    const k = String(key || '').trim();
    if (!k) return null;
    if (!clocks.has(k)) {
      clocks.set(k, {
        t0: nowMs(),
        firstSpeechMs: null,
        hintUsed: false
      });
    }
    return clocks.get(k);
  }

  function startClock(key, reset = false) {
    const k = String(key || '').trim();
    if (!k) return null;
    if (reset || !clocks.has(k)) {
      clocks.set(k, {
        t0: nowMs(),
        firstSpeechMs: null,
        hintUsed: false
      });
    }
    return clocks.get(k);
  }

  function resetClock(key) {
    return startClock(key, true);
  }

  function markHint(key) {
    const c = ensureClock(key);
    if (c) c.hintUsed = true;
    return c;
  }

  function getRecording(key) {
    const k = String(key || '').trim();
    return k ? (recordings.get(k) || null) : null;
  }

  function isRecording(key) {
    if (!activeRecState) return false;
    if (key === undefined || key === null) return true;
    return activeRecState.key === String(key);
  }

  function getActiveKey() {
    return activeRecState ? activeRecState.key : null;
  }

  function getClockMeta(key) {
    const k = String(key || '').trim();
    const rec = getRecording(k);
    const clk = k ? clocks.get(k) : null;
    let latencyMs = null;
    if (rec && Number.isFinite(Number(rec.initiationLatencyMs))) {
      latencyMs = Math.round(Number(rec.initiationLatencyMs));
    } else if (clk) {
      const endT = clk.firstSpeechMs !== null ? clk.firstSpeechMs : nowMs();
      latencyMs = Math.max(0, Math.round(endT - clk.t0));
    }
    return {
      latencyMs,
      hintUsed: Boolean(clk && clk.hintUsed),
      recorded: Boolean(rec),
      recording: rec
    };
  }

  function estimatePitchHz(buffer, sampleRate) {
    if (!buffer || buffer.length < 64 || !sampleRate) return null;
    const size = buffer.length;
    let mean = 0;
    for (let i = 0; i < size; i++) mean += buffer[i];
    mean /= size;

    let rms = 0;
    const centered = new Float32Array(size);
    for (let i = 0; i < size; i++) {
      const v = buffer[i] - mean;
      centered[i] = v;
      rms += v * v;
    }
    rms = Math.sqrt(rms / size);
    if (rms < 0.015) return null;

    // YIN Cumulative Mean Normalized Difference Function (CMNDF) avoids sub-harmonic octave halving & rejects white noise
    const half = Math.floor(size / 2);
    const minLag = Math.max(8, Math.floor(sampleRate / 420));
    const maxLag = Math.min(half - 2, Math.floor(sampleRate / 75));
    if (maxLag <= minLag + 2) return null;

    const cmndf = new Float32Array(maxLag + 2);
    cmndf[0] = 1;
    let runningSum = 0;
    for (let tau = 1; tau <= maxLag + 1; tau++) {
      let diff = 0;
      for (let j = 0; j < half; j++) {
        const d = centered[j] - centered[j + tau];
        diff += d * d;
      }
      runningSum += diff;
      cmndf[tau] = runningSum > 0 ? (diff * tau) / runningSum : 1;
    }

    let tauEst = -1;
    for (let tau = minLag; tau <= maxLag; tau++) {
      if (cmndf[tau] < 0.18) {
        while (tau + 1 <= maxLag && cmndf[tau + 1] < cmndf[tau]) {
          tau += 1;
        }
        tauEst = tau;
        break;
      }
    }

    if (tauEst === -1) {
      let bestTau = minLag;
      let bestVal = cmndf[minLag];
      for (let tau = minLag + 1; tau <= maxLag; tau++) {
        if (cmndf[tau] < bestVal) {
          bestVal = cmndf[tau];
          bestTau = tau;
        }
      }
      if (bestVal >= 0.30) return null;
      tauEst = bestTau;
    }

    let betterTau = tauEst;
    if (tauEst > 1 && tauEst <= maxLag) {
      const s0 = cmndf[tauEst - 1];
      const s1 = cmndf[tauEst];
      const s2 = cmndf[tauEst + 1];
      const denom = 2 * (2 * s1 - s0 - s2);
      if (Math.abs(denom) > 1e-6) {
        betterTau = tauEst + (s2 - s0) / denom;
      }
    }
    if (!Number.isFinite(betterTau) || betterTau <= 0) return null;
    const hz = sampleRate / betterTau;
    return (hz >= 70 && hz <= 440) ? hz : null;
  }

  function classifyF0Delta(f0DeltaSt) {
    if (f0DeltaSt === null || f0DeltaSt === undefined || !Number.isFinite(Number(f0DeltaSt))) {
      return { f0DeltaSt: null, f0Verdict: 'Mic ✓' };
    }
    const val = Number(Number(f0DeltaSt).toFixed(1));
    if (val <= -2.5) return { f0DeltaSt: val, f0Verdict: `Drop ✓ (${val} ST)` };
    if (val >= 2.0) return { f0DeltaSt: val, f0Verdict: `Uptalk ↑ (+${val} ST)` };
    return { f0DeltaSt: val, f0Verdict: `Steady (${val > 0 ? '+' : ''}${val} ST)` };
  }

  function getOrCreateAudioContext() {
    const Ctx = global.AudioContext || global.webkitAudioContext;
    if (!Ctx) return null;
    if (!sharedAudioCtx) {
      sharedAudioCtx = new Ctx();
    }
    if (sharedAudioCtx.state === 'suspended' && typeof sharedAudioCtx.resume === 'function') {
      sharedAudioCtx.resume().catch(() => {});
    }
    return sharedAudioCtx;
  }

  function saveRecordingEntry(key, entry) {
    const prev = recordings.get(key);
    if (prev && prev.url) {
      try { global.URL?.revokeObjectURL(prev.url); } catch (_) {}
    }
    recordings.set(key, entry);
  }

  async function startRecording(key, { onUpdate = null, maxDurationMs = 15000, targetText = '', regId = 'CZ_OVA' } = {}) {
    const k = String(key || '').trim();
    if (!k) return { ok: false, error: 'Missing key' };

    if (activeRecState) {
      stopRecording(activeRecState.key);
    }

    const clk = ensureClock(k);
    if (!global.navigator?.mediaDevices?.getUserMedia || typeof global.MediaRecorder === 'undefined') {
      return { ok: false, error: 'Microphone recording is unavailable in this browser context.' };
    }

    let stream = null;
    try {
      stream = await global.navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        }
      });
    } catch (err) {
      return { ok: false, error: (err && err.message) || 'Microphone permission denied.' };
    }

    const mimeCandidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', ''];
    let recorder = null;
    for (const mime of mimeCandidates) {
      try {
        recorder = mime && global.MediaRecorder.isTypeSupported?.(mime)
          ? new global.MediaRecorder(stream, { mimeType: mime })
          : new global.MediaRecorder(stream);
        break;
      } catch (_) {}
    }
    if (!recorder) {
      stream.getTracks().forEach(t => { try { t.stop(); } catch (_) {} });
      return { ok: false, error: 'MediaRecorder failed to initialize.' };
    }

    const chunks = [];
    const f0Samples = [];
    const startedAtMs = nowMs();
    let samplerTimer = null;
    let maxStopTimer = null;
    let analyser = null;
    let sourceNode = null;
    let timeBuf = null;
    let speechRec = null;
    let capturedTranscript = '';

    try {
      const SpeechRec = global.SpeechRecognition || global.webkitSpeechRecognition;
      if (SpeechRec) {
        speechRec = new SpeechRec();
        speechRec.lang = LANG_BCP47[String(regId || 'CZ_OVA').toUpperCase()] || 'cs-CZ';
        speechRec.interimResults = false;
        speechRec.continuous = false;
        speechRec.maxAlternatives = 1;
        speechRec.onresult = (ev) => {
          try {
            const parts = [];
            for (let i = 0; i < (ev?.results?.length || 0); i++) {
              const t = ev.results[i]?.[0]?.transcript;
              if (t) parts.push(t);
            }
            if (parts.length) capturedTranscript = parts.join(' ').trim();
          } catch (_) {}
        };
        speechRec.onerror = () => {};
        speechRec.start();
      }
    } catch (_) {
      speechRec = null;
    }

    try {
      const ctx = getOrCreateAudioContext();
      if (ctx) {
        analyser = ctx.createAnalyser();
        analyser.fftSize = 2048;
        sourceNode = ctx.createMediaStreamSource(stream);
        sourceNode.connect(analyser);
        timeBuf = new Float32Array(analyser.fftSize);
        samplerTimer = setInterval(() => {
          if (!analyser || !timeBuf) return;
          analyser.getFloatTimeDomainData(timeBuf);
          const pitch = estimatePitchHz(timeBuf, ctx.sampleRate || 48000);
          if (pitch) {
            f0Samples.push(pitch);
            if (clk && clk.firstSpeechMs === null) {
              clk.firstSpeechMs = nowMs();
            }
          }
        }, 80);
      }
    } catch (_) {}

    const cleanupAudioNodes = () => {
      if (samplerTimer) { clearInterval(samplerTimer); samplerTimer = null; }
      if (maxStopTimer) { clearTimeout(maxStopTimer); maxStopTimer = null; }
      try { speechRec?.stop(); } catch (_) {}
      try { sourceNode?.disconnect(); } catch (_) {}
      stream.getTracks().forEach(t => { try { t.stop(); } catch (_) {} });
    };

    recorder.ondataavailable = (ev) => {
      if (ev && ev.data && ev.data.size > 0) chunks.push(ev.data);
    };

    recorder.onstop = () => {
      cleanupAudioNodes();
      const durationMs = Math.max(200, Math.round(nowMs() - startedAtMs));
      const blob = new global.Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
      const url = global.URL?.createObjectURL ? global.URL.createObjectURL(blob) : '';
      let rawDeltaSt = null;
      if (f0Samples.length >= 4) {
        const third = Math.max(1, Math.floor(f0Samples.length / 3));
        const firstSlice = f0Samples.slice(0, third);
        const lastSlice = f0Samples.slice(-third);
        const avgFirst = firstSlice.reduce((a, b) => a + b, 0) / firstSlice.length;
        const avgLast = lastSlice.reduce((a, b) => a + b, 0) / lastSlice.length;
        if (avgFirst > 0 && avgLast > 0) {
          rawDeltaSt = 12 * Math.log2(avgLast / avgFirst);
        }
      }
      const cls = classifyF0Delta(rawDeltaSt);
      const initLatency = clk && clk.firstSpeechMs !== null
        ? Math.max(0, Math.round(clk.firstSpeechMs - clk.t0))
        : Math.max(0, Math.round(startedAtMs - (clk ? clk.t0 : startedAtMs)));

      const lex = evaluateLexicalMatch(capturedTranscript, targetText);

      const entry = {
        key: k,
        url,
        blob,
        durationMs,
        initiationLatencyMs: initLatency,
        f0DeltaSt: cls.f0DeltaSt,
        f0Verdict: cls.f0Verdict,
        f0Contour: downsampleContour(f0Samples, 24),
        transcript: lex.transcript,
        lexicalHitRatio: lex.hitRatio,
        lexicalVerdict: lex.verdict,
        recordedAt: new Date().toISOString()
      };
      saveRecordingEntry(k, entry);
      if (activeRecState && activeRecState.key === k) {
        activeRecState = null;
      }
      if (typeof onUpdate === 'function') {
        try { onUpdate(entry); } catch (_) {}
      }
    };

    activeRecState = { key: k, recorder, cleanup: cleanupAudioNodes };
    recorder.start(120);
    maxStopTimer = setTimeout(() => {
      stopRecording(k);
    }, maxDurationMs);

    if (typeof onUpdate === 'function') {
      try { onUpdate({ key: k, recordingInProgress: true }); } catch (_) {}
    }
    return { ok: true, key: k };
  }

  function stopRecording(key) {
    if (!activeRecState) return false;
    if (key && activeRecState.key !== String(key)) return false;
    const rec = activeRecState.recorder;
    try {
      if (rec && rec.state !== 'inactive') {
        rec.stop();
        return true;
      }
    } catch (_) {
      activeRecState.cleanup?.();
      activeRecState = null;
    }
    return false;
  }

  function downsampleContour(samples, maxPts = 24) {
    if (!Array.isArray(samples) || !samples.length) return [];
    if (samples.length <= maxPts) return samples.map(n => Number(n.toFixed(1)));
    const out = [];
    for (let i = 0; i < maxPts; i++) {
      const idx = Math.min(samples.length - 1, Math.floor((i / (maxPts - 1)) * (samples.length - 1)));
      out.push(Number(samples[idx].toFixed(1)));
    }
    return out;
  }

  function buildSyntheticContour(f0DeltaSt, count = 12) {
    const startHz = 160;
    const delta = Number.isFinite(Number(f0DeltaSt)) ? Number(f0DeltaSt) : 0;
    const out = [];
    for (let i = 0; i < count; i++) {
      const t = count <= 1 ? 1 : i / (count - 1);
      const wave = Math.sin(t * Math.PI * 2) * 0.35;
      const st = delta * t + wave;
      out.push(Number((startHz * Math.pow(2, st / 12)).toFixed(1)));
    }
    return out;
  }

  function simulateRecordedAttempt(key, { durationMs = 2400, f0DeltaSt = -4.2, initiationLatencyMs = 1350, transcript = '', targetText = '' } = {}) {
    const k = String(key || '').trim();
    if (!k) return null;
    const clk = ensureClock(k);
    if (clk) {
      clk.firstSpeechMs = clk.t0 + Math.max(0, Number(initiationLatencyMs) || 1200);
    }
    const cls = classifyF0Delta(f0DeltaSt);
    const lex = evaluateLexicalMatch(transcript, targetText);
    const blob = typeof global.Blob === 'function' ? new global.Blob(['SIM_VOICE_OPUS'], { type: 'audio/webm' }) : null;
    const url = blob && global.URL?.createObjectURL ? global.URL.createObjectURL(blob) : '';
    const entry = {
      key: k,
      url,
      blob,
      durationMs: Number(durationMs || 2400),
      initiationLatencyMs: Number(initiationLatencyMs || 1350),
      f0DeltaSt: cls.f0DeltaSt,
      f0Verdict: cls.f0Verdict,
      f0Contour: buildSyntheticContour(cls.f0DeltaSt, 12),
      transcript: lex.transcript,
      lexicalHitRatio: lex.hitRatio,
      lexicalVerdict: lex.verdict,
      simulated: true,
      recordedAt: new Date().toISOString()
    };
    saveRecordingEntry(k, entry);
    return entry;
  }

  function renderPitchSparklineSvg(key, { width = 92, height = 22 } = {}) {
    const rec = getRecording(key);
    if (!rec) return '';
    const ptsRaw = Array.isArray(rec.f0Contour) && rec.f0Contour.length >= 2
      ? rec.f0Contour
      : buildSyntheticContour(rec.f0DeltaSt, 10);
    const minHz = Math.min(...ptsRaw);
    const maxHz = Math.max(...ptsRaw);
    const span = Math.max(8, maxHz - minHz);
    const padX = 3;
    const padY = 3;
    const usableW = Math.max(10, width - padX * 2);
    const usableH = Math.max(6, height - padY * 2);

    const coords = ptsRaw.map((hz, idx) => {
      const x = padX + (ptsRaw.length <= 1 ? 0 : (idx / (ptsRaw.length - 1)) * usableW);
      const y = padY + (1 - (hz - minHz) / span) * usableH;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    }).join(' ');

    const delta = rec.f0DeltaSt;
    const strokeColor = delta !== null && delta <= -2.5 ? '#81C995' : (delta !== null && delta >= 2.0 ? '#F28B82' : '#FDD663');
    const midY = (height / 2).toFixed(1);
    return `<svg data-f0-sparkline="true" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" class="inline-block align-middle shrink-0" aria-label="Pitch Contour Sparkline"><line x1="${padX}" y1="${midY}" x2="${width - padX}" y2="${midY}" stroke="rgba(255,255,255,0.14)" stroke-dasharray="2,2" stroke-width="1"/><polyline fill="none" stroke="${strokeColor}" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" points="${coords}"/></svg>`;
  }

  let roomNoiseActive = false;
  let roomNoiseNode = null;
  let roomNoiseGain = null;
  let fastSpeechRateActive = false;

  function setRoomNoise(on) {
    roomNoiseActive = Boolean(on);
    if (!roomNoiseActive) {
      try { roomNoiseNode?.stop(); } catch (_) {}
      try { roomNoiseNode?.disconnect(); } catch (_) {}
      try { roomNoiseGain?.disconnect(); } catch (_) {}
      roomNoiseNode = null;
      roomNoiseGain = null;
      return false;
    }
    try {
      const ctx = getOrCreateAudioContext();
      if (ctx && !roomNoiseNode) {
        const sr = ctx.sampleRate || 44100;
        const len = sr * 3;
        const buf = ctx.createBuffer(1, len, sr);
        const data = buf.getChannelData(0);
        let b0 = 0; let b1 = 0; let b2 = 0;
        for (let i = 0; i < len; i++) {
          const white = Math.random() * 2 - 1;
          b0 = 0.99765 * b0 + white * 0.0990460;
          b1 = 0.96300 * b1 + white * 0.2965164;
          b2 = 0.57000 * b2 + white * 1.0526913;
          data[i] = (b0 + b1 + b2 + white * 0.1848) * 0.06;
        }
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 720;
        const gain = ctx.createGain();
        gain.gain.value = 0.12;
        src.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        src.start();
        roomNoiseNode = src;
        roomNoiseGain = gain;
      }
    } catch (_) {}
    return true;
  }

  function toggleRoomNoise() {
    return setRoomNoise(!roomNoiseActive);
  }

  function isRoomNoiseOn() {
    return roomNoiseActive;
  }

  function setFastSpeechRate(fast) {
    fastSpeechRateActive = Boolean(fast);
    return fastSpeechRateActive;
  }

  function toggleFastSpeechRate() {
    return setFastSpeechRate(!fastSpeechRateActive);
  }

  function isFastSpeechRate() {
    return fastSpeechRateActive;
  }

  function getSpeechRate() {
    return fastSpeechRateActive ? 1.15 : 0.95;
  }

  function playSelfOnly(key) {
    const rec = getRecording(key);
    if (!rec || !rec.url || typeof global.Audio !== 'function') return false;
    try {
      const audio = new global.Audio(rec.url);
      audio.play().catch(() => {});
      return true;
    } catch (_) {
      return false;
    }
  }

  function playAB(key, { nativePlayFn, nativeText = '', regId = 'CZ_OVA', gapMs = 420 } = {}) {
    const rec = getRecording(key);
    let waitMs = 1800;
    if (typeof nativePlayFn === 'function') {
      try {
        const ret = nativePlayFn();
        if (Number.isFinite(Number(ret)) && Number(ret) > 0) waitMs = Number(ret);
      } catch (_) {}
    } else if (nativeText && global.PolyglotMobile && typeof global.PolyglotMobile.speak === 'function') {
      global.PolyglotMobile.speak(nativeText, regId);
      const cleanLen = String(nativeText).replace(/<[^>]+>/g, '').trim().length;
      waitMs = Math.max(1200, Math.min(4800, cleanLen * 62));
    }

    if (rec && rec.url) {
      setTimeout(() => {
        playSelfOnly(key);
      }, waitMs + gapMs);
      return true;
    }
    return false;
  }

  global.PolyglotVoiceShadow = {
    startClock,
    resetClock,
    markHint,
    getClockMeta,
    getRecording,
    isRecording,
    getActiveKey,
    startRecording,
    stopRecording,
    simulateRecordedAttempt,
    renderPitchSparklineSvg,
    setRoomNoise,
    toggleRoomNoise,
    isRoomNoiseOn,
    setFastSpeechRate,
    toggleFastSpeechRate,
    isFastSpeechRate,
    getSpeechRate,
    evaluateLexicalMatch,
    estimatePitchHz,
    playSelfOnly,
    playAB
  };
})(window);
