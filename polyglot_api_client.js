/**
 * Polyglot Riff Atelier v3.4 — Browser SDK, Instant GitHub Pages Shard Engine,
 * Cross-Tab Context Sync Bus (PolyglotSyncBus) & Mobile-Web Ergonomics.
 *
 * Works seamlessly across:
 *   1. GitHub Pages / Static Cloud Hosting (https://<user>.github.io/<repo>/ -> instant <30ms ./db/*.db.json shard hydration)
 *   2. FastAPI Live Stack (http://127.0.0.1:8765 or Wi-Fi LAN http://192.168.x.x:8765)
 *   3. Offline Mobile/Desktop Browser Mode (Service Worker + localStorage outbox replay)
 */
(function (global) {
  'use strict';
  const DEFAULT_API_ORIGIN = 'http://127.0.0.1:8765';
  const OUTBOX_STORAGE_KEY = 'polyglot_client_outbox_v34';
  const ORIGIN_STORAGE_KEY = 'polyglot_api_origin';
  const CONTEXT_STORAGE_KEY = 'polyglot_active_context_v34';
  const UNIFIED_FSRS_STORAGE_KEY = 'polyglot_unified_fsrs_v42';
  const LEGACY_ANTHEM_FSRS_KEY = 'polyglot_anthem_fsrs_v37';
  const VAULT_STORAGE_KEY = 'polyglot_user_vault_v1';
  const VAULT_DEVICE_KEY = 'polyglot_device_id_v1';
  const PROMOTED_PHRASE_KEY = 'polyglot_promoted_phrase_v1';
  const LYRIC_REMIX_STORAGE_KEY = 'polyglot_stanza_remixes_v1';
  const CUSTOM_SPINOFFS_STORAGE_KEY = 'polyglot_arena_spinoffs_v1';
  const ATELIER_STATE_STORAGE_KEY = 'POLYGLOT_NEO4J_RIFF_STATE_V3_1';
  const AUDIO_CUES_STORAGE_KEY = 'polyglot_stanza_audio_cues_v1';
  const FIELD_CAPTURES_STORAGE_KEY = 'polyglot_field_captures_v1';
  const LEGACY_APP_ROUTES = {
    'polyglot_riff_studio_v3_0_neo4j_srs_heatmap.html': {
      appUrl: 'polyglot_riff_studio_v3_1_atelier_edition.html',
      subview: 'graph'
    },
    'polyglot_riff_studio_v1_zero_corporate.html': {
      appUrl: 'polyglot_riff_studio_v3_1_atelier_edition.html',
      subview: 'lounge'
    },
    'polyglot_audio_rhythm_studio_v4_5.html': {
      appUrl: 'regional_lyric_flashcards.html',
      subview: 'rhythm'
    }
  };
  const SHARD_FILES = [
    'cz_ova.db.json',
    'at_vie.db.json',
    'ru_ala.db.json',
    'en_yyc.db.json',
    'es_sot.db.json'
  ];

  // Canonical 5-Culture Metadata Registry for Cross-Tab Sync
  const CULTURE_META = {
    CZ_OVA: { registerId: 'CZ_OVA', formalId: 'CZ_STD', lowerKey: 'cz_ova', langCode: 'cs', langName: 'Czech', shortCode: 'CZ', flag: '🇨🇿', city: 'Ostrava', anthemIdx: 0 },
    AT_VIE: { registerId: 'AT_VIE', formalId: 'DE_STD', lowerKey: 'at_vie', langCode: 'de', langName: 'German', shortCode: 'AT', flag: '🇦🇹', city: 'Vienna', anthemIdx: 1 },
    RU_ALA: { registerId: 'RU_ALA', formalId: 'RU_STD', lowerKey: 'ru_ala', langCode: 'ru', langName: 'Russian', shortCode: 'KZ', flag: '🇰🇿', city: 'Almaty', anthemIdx: 2 },
    EN_YYC: { registerId: 'EN_YYC', formalId: 'EN_STD', lowerKey: 'en_yyc', langCode: 'en', langName: 'English', shortCode: 'CA', flag: '🇨🇦', city: 'Calgary', anthemIdx: 3 },
    ES_SOT: { registerId: 'ES_SOT', formalId: 'ES_STD', lowerKey: 'es_sot', langCode: 'es', langName: 'Spanish', shortCode: 'ES', flag: '🇪🇸', city: 'Sotogrande', anthemIdx: 4 }
  };

  function normalizeCulture(input) {
    if (!input) return CULTURE_META.CZ_OVA;
    const raw = String(input).trim().toUpperCase();
    if (CULTURE_META[raw]) return CULTURE_META[raw];
    if (raw === 'WEEKND') return CULTURE_META.EN_YYC;
    const byCode = {
      CS: 'CZ_OVA', CZ: 'CZ_OVA', CZ_STD: 'CZ_OVA',
      DE: 'AT_VIE', AT: 'AT_VIE', DE_STD: 'AT_VIE',
      RU: 'RU_ALA', KZ: 'RU_ALA', RU_STD: 'RU_ALA',
      EN: 'EN_YYC', CA: 'EN_YYC', EN_STD: 'EN_YYC',
      ES: 'ES_SOT', ES_STD: 'ES_SOT'
    };
    return CULTURE_META[byCode[raw]] || CULTURE_META.CZ_OVA;
  }

  function hasCustomApiOrigin() {
    try {
      const custom = global.localStorage && global.localStorage.getItem(ORIGIN_STORAGE_KEY);
      return Boolean(custom && custom.trim());
    } catch (_) {
      return false;
    }
  }

  function isStaticCloudHost() {
    if (hasCustomApiOrigin()) return false;
    try {
      const loc = global.location;
      if (!loc) return false;
      if (loc.protocol === 'file:') return true;
      const host = (loc.hostname || '').toLowerCase();
      if (
        host.endsWith('.github.io') ||
        host.endsWith('.netlify.app') ||
        host.endsWith('.vercel.app') ||
        host.endsWith('.pages.dev') ||
        host.endsWith('.cloudflarepages.com')
      ) {
        return true;
      }
    } catch (_) {}
    return false;
  }

  function resolveBaseOrigin() {
    try {
      const custom = global.localStorage && global.localStorage.getItem(ORIGIN_STORAGE_KEY);
      if (custom && custom.trim()) {
        return custom.trim().replace(/\/+$/, '');
      }
      if (global.location && global.location.protocol && global.location.protocol.startsWith('http')) {
        return global.location.origin;
      }
    } catch (_) {}
    return DEFAULT_API_ORIGIN;
  }

  let baseOrigin = resolveBaseOrigin();
  let cachedOfflineState = null;

  async function requestJson(path, options = {}, timeoutMs = 6000) {
    if (isStaticCloudHost()) {
      throw new Error('Static cloud host active (instant .db.json shard mode)');
    }
    baseOrigin = resolveBaseOrigin();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const resp = await fetch(`${baseOrigin}${path}`, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          ...(options.headers || {})
        },
        signal: controller.signal
      });
      if (!resp.ok) {
        const text = await resp.text();
        throw new Error(`HTTP ${resp.status}: ${text}`);
      }
      return await resp.json();
    } finally {
      clearTimeout(timer);
    }
  }

  // =========================================================================
  // UNIFIED CROSS-APP FSRS STORE (PolyglotFSRS)
  // =========================================================================
  function createEmptyFsrsStore() {
    return { schemaVersion: '4.2', byEdgeId: {}, byCardUid: {}, updatedAt: 0 };
  }

  function readUnifiedFsrsStore() {
    let store = createEmptyFsrsStore();
    let dirty = false;
    try {
      if (global.localStorage) {
        const raw = global.localStorage.getItem(UNIFIED_FSRS_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object') {
            store = {
              schemaVersion: '4.2',
              byEdgeId: (parsed.byEdgeId && typeof parsed.byEdgeId === 'object') ? parsed.byEdgeId : {},
              byCardUid: (parsed.byCardUid && typeof parsed.byCardUid === 'object') ? parsed.byCardUid : {},
              updatedAt: Number(parsed.updatedAt || 0)
            };
          }
        }
        // One-time non-destructive migration from legacy anthem FSRS storage
        const legacyRaw = global.localStorage.getItem(LEGACY_ANTHEM_FSRS_KEY);
        if (legacyRaw && Object.keys(store.byCardUid).length === 0) {
          const legacyMap = JSON.parse(legacyRaw);
          if (legacyMap && typeof legacyMap === 'object') {
            Object.entries(legacyMap).forEach(([cardUid, entry]) => {
              if (!entry || typeof entry !== 'object') return;
              const rec = {
                edgeId: entry.edgeId || null,
                cardUid,
                stability: Number(entry.stability || 4.0),
                retrievability: Number(entry.retrievability || 90),
                drills: Number(entry.drills || 1),
                daysAgo: 0,
                lastGrade: entry.lastGrade || null,
                weight: entry.weight !== undefined ? Number(entry.weight) : undefined,
                updatedAt: entry.updatedAt || new Date().toISOString()
              };
              store.byCardUid[cardUid] = rec;
              if (rec.edgeId && !store.byEdgeId[rec.edgeId]) {
                store.byEdgeId[rec.edgeId] = rec;
              }
              dirty = true;
            });
          }
        }
        if (dirty) {
          store.updatedAt = Date.now();
          global.localStorage.setItem(UNIFIED_FSRS_STORAGE_KEY, JSON.stringify(store));
        }
      }
    } catch (_) {}
    return store;
  }

  function writeUnifiedFsrsStore(store) {
    try {
      if (global.localStorage) {
        global.localStorage.setItem(UNIFIED_FSRS_STORAGE_KEY, JSON.stringify(store));
      }
    } catch (_) {}
  }

  function mergeFsrsRecord(existing, incoming, preferIncomingOnTie = false) {
    if (!incoming || typeof incoming !== 'object') return existing || null;
    if (!existing || typeof existing !== 'object') {
      return {
        ...incoming,
        channels: {
          ear: 0,
          cloze: 0,
          mouth: 0,
          field: 0,
          ...(incoming.channels || {})
        },
        noiseVerified: Boolean(incoming.noiseVerified)
      };
    }
    const mergedChannels = {
      ear: 0,
      cloze: 0,
      mouth: 0,
      field: 0
    };
    ['ear', 'cloze', 'mouth', 'field'].forEach((ch) => {
      mergedChannels[ch] = Math.max(
        Number(existing.channels?.[ch] || 0),
        Number(incoming.channels?.[ch] || 0)
      );
    });
    const proofTier =
      mergedChannels.field >= 80 ? 'field' :
      mergedChannels.mouth >= 80 ? 'mouth' :
      mergedChannels.cloze >= 80 ? 'cloze' :
      mergedChannels.ear >= 80 ? 'ear' :
      (existing.proofTier && existing.proofTier !== 'self' ? existing.proofTier : (incoming.proofTier || 'self'));

    const incTs = Date.parse(incoming.updatedAt || '') || 0;
    const curTs = Date.parse(existing.updatedAt || '') || 0;
    const takeIncoming = incTs > curTs || (preferIncomingOnTie && incTs >= curTs);
    const primary = takeIncoming ? incoming : existing;
    const secondary = takeIncoming ? existing : incoming;

    const pickVerifiedBy = () => {
      if (primary.verifiedBy && primary.verifiedBy !== 'self') return primary.verifiedBy;
      if (secondary.verifiedBy && secondary.verifiedBy !== 'self') return secondary.verifiedBy;
      return primary.verifiedBy || secondary.verifiedBy || 'self';
    };

    return {
      ...secondary,
      ...primary,
      edgeId: primary.edgeId || secondary.edgeId || null,
      cardUid: primary.cardUid || secondary.cardUid || null,
      verifiedBy: pickVerifiedBy(),
      latencyMs: primary.latencyMs ?? secondary.latencyMs ?? null,
      hintUsed: Boolean(primary.hintUsed),
      capReason: primary.capReason || secondary.capReason || '',
      f0DeltaSt: (primary.f0DeltaSt !== null && primary.f0DeltaSt !== undefined)
        ? primary.f0DeltaSt
        : (secondary.f0DeltaSt ?? null),
      noiseVerified: Boolean(existing.noiseVerified || incoming.noiseVerified),
      channels: mergedChannels,
      proofTier
    };
  }

  function mergeFsrsStore(incoming) {
    if (!incoming || typeof incoming !== 'object') return readUnifiedFsrsStore();
    const cur = readUnifiedFsrsStore();
    const mergeBucket = (target, src) => {
      if (!src || typeof src !== 'object') return;
      Object.entries(src).forEach(([k, val]) => {
        if (!val || typeof val !== 'object') return;
        target[k] = mergeFsrsRecord(target[k], val, true);
      });
    };
    mergeBucket(cur.byEdgeId, incoming.byEdgeId);
    mergeBucket(cur.byCardUid, incoming.byCardUid);
    cur.updatedAt = Math.max(cur.updatedAt || 0, Number(incoming.updatedAt || Date.now()));
    writeUnifiedFsrsStore(cur);
    return cur;
  }

  function computeDynamicFsrsState(rec, nowMs = Date.now()) {
    if (!rec || typeof rec !== 'object') return rec;
    const parsedTs = Date.parse(rec.updatedAt || '');
    const elapsedDays = Number.isFinite(parsedTs)
      ? Math.max(0, Math.floor((nowMs - parsedTs) / 86400000))
      : 0;
    const baseDays = Number.isFinite(Number(rec.daysAgo)) ? Math.max(0, Number(rec.daysAgo)) : 0;
    const effDaysAgo = baseDays + elapsedDays;
    const effStability = Number(rec.stability) > 0
      ? Number(rec.stability)
      : Math.max(1, Number(rec.drills || 1)) * 3.0;
    const dynamicR = effDaysAgo === 0
      ? Number(rec.retrievability ?? 95)
      : Math.round(100 * Math.pow(1 + effDaysAgo / (9 * effStability), -1));
    const rusty = dynamicR < 75 || (typeof rec.weight === 'number' && rec.weight < 0.60) || effDaysAgo >= 7;
    return {
      ...rec,
      daysAgo: effDaysAgo,
      retrievability: dynamicR,
      rusty
    };
  }

  function overlayEdgesWithFsrs(edges) {
    if (!Array.isArray(edges)) return [];
    const store = readUnifiedFsrsStore();
    const nowMs = Date.now();
    edges.forEach(edge => {
      if (!edge) return;
      const rawRec = (edge.id && store.byEdgeId[edge.id]) || (edge.target && store.byCardUid[edge.target]);
      if (!rawRec) return;
      const rec = computeDynamicFsrsState(rawRec, nowMs);
      if (typeof rec.weight === 'number' && Number.isFinite(rec.weight)) {
        edge.weight = rec.weight;
      }
      if (typeof rec.stability === 'number' && Number.isFinite(rec.stability)) {
        edge.stability = rec.stability;
      }
      if (typeof rec.drills === 'number' && Number.isFinite(rec.drills)) {
        edge.drills = rec.drills;
      }
      if (typeof rec.daysAgo === 'number' && Number.isFinite(rec.daysAgo)) {
        edge.daysAgo = rec.daysAgo;
      }
      if (typeof rec.retrievability === 'number' && Number.isFinite(rec.retrievability)) {
        edge.retrievability = rec.retrievability;
      }
      edge.rusty = Boolean(rec.rusty);
    });
    return edges;
  }

  function synthesizeDefaultEdgesFromCards(cards) {
    const stageOrder = ['COMPLIMENT', 'CHAMELEON', 'COUNTERACT', 'CURIOSITY'];
    const regShort = {
      CZ_OVA: 'CZ',
      AT_VIE: 'AT',
      RU_ALA: 'RU',
      EN_YYC: 'EN',
      ES_SOT: 'ES'
    };
    const byReg = new Map();
    (cards || []).forEach(c => {
      if (!c || !c.lang || !regShort[c.lang]) return;
      if ((c.arena || 'terrace') !== 'terrace' || c.lens_id) return;
      if (!byReg.has(c.lang)) byReg.set(c.lang, {});
      const bucket = byReg.get(c.lang);
      if (!bucket[c.stage]) bucket[c.stage] = c;
    });
    const edges = [];
    byReg.forEach((bucket, regId) => {
      const code = regShort[regId];
      for (let i = 0; i < stageOrder.length - 1; i++) {
        const src = bucket[stageOrder[i]];
        const tgt = bucket[stageOrder[i + 1]];
        if (!src || !tgt) continue;
        edges.push({
          id: `E_${code}_${i + 1}`,
          source: src.uid,
          target: tgt.uid,
          type: 'FLOWS_TO',
          weight: 0.78,
          stability: 6.0,
          drills: 3,
          daysAgo: 1,
          retrievability: 98
        });
      }
    });
    return overlayEdgesWithFsrs(edges);
  }

  // =========================================================================
  // CLIENT-SIDE OFFLINE OUTBOX (localStorage queue -> POST /api/v1/sync/client-outbox)
  // =========================================================================
  function getOutboxEvents() {
    try {
      const raw = global.localStorage ? global.localStorage.getItem(OUTBOX_STORAGE_KEY) : null;
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  function saveOutboxEvents(events) {
    try {
      if (global.localStorage) {
        global.localStorage.setItem(OUTBOX_STORAGE_KEY, JSON.stringify(events));
      }
      if (typeof global.dispatchEvent === 'function') {
        global.dispatchEvent(new CustomEvent('polyglot:outbox-updated', {
          detail: { count: events.length }
        }));
      }
    } catch (_) {}
  }

  function enqueueOutboxEvent(type, payload) {
    const events = getOutboxEvents();
    const entry = {
      id: `ev_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      type,
      payload,
      queued_at: new Date().toISOString()
    };
    events.push(entry);
    saveOutboxEvents(events);
    return entry;
  }

  // =========================================================================
  // OFFLINE .db.json SHARD ASSEMBLER (Instant on GitHub Pages or Offline)
  // =========================================================================
  const lyricShardCache = new Map();
  const frequencyResponseCache = new Map();

  async function fetchLocalShardJson(filename) {
    const resp = await fetch(`./db/${filename}`);
    if (!resp.ok) throw new Error(`Shard ${filename} HTTP ${resp.status}`);
    return await resp.json();
  }

  async function fetchLocalLyricShard(songUidOrPath) {
    const raw = String(songUidOrPath || '').trim();
    if (!raw) throw new Error('Missing songUid for lyric shard');
    const cacheKey = raw.replace(/^(\.\/)?db\/lyrics\//i, '').replace(/\.lyrics\.json$/i, '').toLowerCase();
    if (lyricShardCache.has(cacheKey)) {
      return lyricShardCache.get(cacheKey);
    }
    const targetPath = raw.includes('/')
      ? (raw.startsWith('.') ? raw : `./${raw}`)
      : `./db/lyrics/${cacheKey}.lyrics.json`;
    const resp = await fetch(targetPath);
    if (!resp.ok) throw new Error(`Lyric shard ${targetPath} HTTP ${resp.status}`);
    const data = await resp.json();
    if (!Array.isArray(data.lyric_stanzas) && Array.isArray(data.stanzas_lines)) {
      data.lyric_stanzas = data.stanzas_lines.map(lines => (Array.isArray(lines) ? lines.join('\n') : String(lines || '')));
    }
    if (!data.full_lyrics && Array.isArray(data.lyric_stanzas)) {
      data.full_lyrics = data.lyric_stanzas.join('\n\n');
    }
    lyricShardCache.set(cacheKey, data);
    return data;
  }

  function clearLyricShardCache(songUid = '') {
    if (!songUid) {
      lyricShardCache.clear();
      frequencyResponseCache.clear();
      return;
    }
    const key = String(songUid).trim().toLowerCase();
    lyricShardCache.delete(key);
    frequencyResponseCache.delete(key);
  }

  async function assembleOfflineStateFromShards(includeFormalPersonas = false) {
    if (cachedOfflineState && !includeFormalPersonas) {
      return cachedOfflineState;
    }
    const fabric = await fetchLocalShardJson('polyglot_fabric.db.json');
    const shards = await Promise.all(SHARD_FILES.map(f => fetchLocalShardJson(f)));

    const personas = {};
    const allRegisters = {};
    const idioms = {};
    const allCards = [];
    const terraceCards = [];
    const vocab = [...(fabric.vocab_alert_nodes || [])];

    shards.forEach(sh => {
      Object.entries(sh.personas || {}).forEach(([id, p]) => {
        allRegisters[id] = p;
        if (includeFormalPersonas || p.tier === 'REGIONAL') {
          personas[id] = p;
        }
      });
      Object.entries(sh.idioms || {}).forEach(([term, idm]) => {
        idioms[term] = idm;
      });
      (sh.vocab || []).forEach(v => vocab.push(v));
      (sh.cards || []).forEach(c => {
        const cardItem = {
          uid: c.uid,
          lang: c.lang,
          stage: c.stage,
          arena: c.arena || 'terrace',
          lens_id: c.lens || null,
          title: c.title || '',
          text: c.text,
          phonetics: c.phonetics || '',
          english: c.english || '',
          delivery: c.delivery || '',
          idioms: c.idioms || []
        };
        allCards.push(cardItem);
        if ((c.arena || 'terrace') === 'terrace' && !c.lens) {
          terraceCards.push(cardItem);
        }
      });
    });

    const songs = (fabric.songs || []).map(s => ({
      ...s,
      translations: s.translations || {
        ES: s.translation_es || '',
        EN: s.translation_en || '',
        CZ: s.translation_cz || '',
        DE: s.translation_de || '',
        RU: s.translation_ru || ''
      }
    }));

    const offlineEdges = synthesizeDefaultEdgesFromCards(terraceCards);

    const assembled = {
      offlineShardMode: true,
      schema_version: fabric.schema_version || '3.5.0',
      arenas: fabric.arenas || [],
      personas,
      allRegisters,
      idioms,
      cards: terraceCards,
      allCards,
      bridges: fabric.bridges || [],
      edges: offlineEdges,
      roomStates: fabric.room_states || [],
      falseFriends: fabric.false_friends || [],
      songs,
      vocab,
      vocabFalseFriendAlerts: fabric.vocab_false_friend_alerts || [],
      vibeLinks: fabric.vibe_links || [],
      stagedWebhooks: fabric.staged_webhooks || []
    };

    if (!includeFormalPersonas) {
      cachedOfflineState = assembled;
    }
    return assembled;
  }

  async function assembleRegisterSwitcherFromShards(langCode = 'cs') {
    const meta = normalizeCulture(langCode);
    const st = await assembleOfflineStateFromShards(true);
    // Notice: English formal register in shards is EN_EXEC (while CULTURE_META.formalId uses EN_STD as alias)
    const formalKey = st.allRegisters[meta.formalId]
      ? meta.formalId
      : (meta.langCode === 'en' && st.allRegisters.EN_EXEC ? 'EN_EXEC' : meta.formalId);
    const formalRegister = st.allRegisters[formalKey] || {};
    const regionalRegister = st.allRegisters[meta.registerId] || {};

    const stageOrder = { COMPLIMENT: 1, CHAMELEON: 2, COUNTERACT: 3, CURIOSITY: 4 };
    const stripHtml = (s) => String(s || '').replace(/<[^>]+>/g, '');
    const mapCard = (c) => ({
      uid: c.uid,
      register_id: c.lang,
      stage: c.stage,
      arena: c.arena,
      title: c.title || c.stage,
      text_plain: stripHtml(c.text),
      text_html: c.text,
      phonetics: c.phonetics || '',
      english_gloss: c.english || '',
      delivery_cue: c.delivery || '',
      idiom_terms: c.idioms || []
    });

    const formalCards = st.allCards
      .filter(c => c.lang === formalKey && !c.lens_id)
      .sort((a, b) => {
        const sa = stageOrder[a.stage] || 99;
        const sb = stageOrder[b.stage] || 99;
        if (sa !== sb) return sa - sb;
        const aPref = a.uid.startsWith(formalKey) ? 0 : 1;
        const bPref = b.uid.startsWith(formalKey) ? 0 : 1;
        return aPref - bPref;
      })
      .map(mapCard);

    const regionalCandidates = st.allCards
      .filter(c => c.lang === meta.registerId && !c.lens_id && (c.arena === 'b2b' || c.arena === 'terrace'))
      .sort((a, b) => {
        const aa = a.arena === 'b2b' ? 0 : 1;
        const ab = b.arena === 'b2b' ? 0 : 1;
        if (aa !== ab) return aa - ab;
        return (stageOrder[a.stage] || 99) - (stageOrder[b.stage] || 99);
      });

    const byStage = {};
    regionalCandidates.forEach(rc => {
      if (!byStage[rc.stage]) {
        byStage[rc.stage] = mapCard(rc);
      }
    });
    const regionalCards = ['COMPLIMENT', 'CHAMELEON', 'COUNTERACT', 'CURIOSITY']
      .map(stage => byStage[stage])
      .filter(Boolean);

    const dropBridge = (st.bridges || [])
      .filter(b => b.from_register === formalKey && b.to_register === meta.registerId)
      .sort((a, b) => Number(b.weight || 0) - Number(a.weight || 0))[0] || null;

    const sequence = [];
    ['COMPLIMENT', 'CHAMELEON'].forEach(stage => {
      const fc = formalCards.find(c => c.stage === stage);
      if (fc && formalRegister.id) {
        sequence.push({
          uid: fc.uid,
          reg: formalRegister.id,
          tier: 'FORMAL',
          stage: fc.stage,
          lang: `${formalRegister.name} (${formalRegister.address_form || ''})`,
          vibe: formalRegister.subtitle || '',
          text: fc.text_plain,
          text_html: fc.text_html,
          phonetics: fc.phonetics,
          english: fc.english_gloss,
          mechanics: formalRegister.trick || formalRegister.intimacy_trick || '',
          delivery: fc.delivery_cue || formalRegister.posture || ''
        });
      }
    });

    if (dropBridge && formalRegister.id && regionalRegister.id) {
      sequence.push({
        uid: dropBridge.uid,
        reg: 'BRIDGE',
        tier: 'BRIDGE',
        stage: 'REGISTER_DROP_BRIDGE',
        lang: `Code-Switch Pivot (${formalRegister.id} → ${regionalRegister.id})`,
        vibe: `PIVOTS_VIA (Weight: ${Number(dropBridge.weight || 0).toFixed(2)})`,
        text: stripHtml(dropBridge.text),
        text_html: dropBridge.text,
        phonetics: '',
        english: dropBridge.mlf_boundary_note || '',
        mechanics: dropBridge.mlf_boundary_note || 'Mid-sentence matrix shift from formal to insider peer',
        delivery: dropBridge.vocal_cue || ''
      });
    }

    ['COUNTERACT', 'CURIOSITY'].forEach(stage => {
      const rc = byStage[stage];
      if (rc && regionalRegister.id) {
        sequence.push({
          uid: rc.uid,
          reg: regionalRegister.id,
          tier: 'REGIONAL',
          stage: rc.stage,
          lang: `${regionalRegister.name} (${regionalRegister.address_form || ''})`,
          vibe: regionalRegister.subtitle || '',
          text: rc.text_plain,
          text_html: rc.text_html,
          phonetics: rc.phonetics,
          english: rc.english_gloss,
          mechanics: regionalRegister.trick || regionalRegister.intimacy_trick || '',
          delivery: rc.delivery_cue || regionalRegister.posture || ''
        });
      }
    });

    const language = {
      code: meta.langCode,
      name: meta.langName || meta.city,
      flag: meta.flag,
      family: regionalRegister.family || ''
    };

    return {
      language,
      formal_register: formalRegister,
      regional_register: regionalRegister,
      bridge: dropBridge,
      sequence,
      all_formal_cards: formalCards,
      all_regional_cards: regionalCards,
      false_friends: st.falseFriends || [],
      offlineShardMode: true
    };
  }

  const ARENA_ALIASES = {
    general: 'terrace',
    lounge: 'terrace',
    banter: 'spark'
  };

  function normalizeArenaId(arena) {
    const raw = String(arena || 'terrace').trim().toLowerCase();
    return ARENA_ALIASES[raw] || raw || 'terrace';
  }

  // =========================================================================
  // PUBLIC POLYGLOT API CLIENT
  // =========================================================================
  const api = {
    CULTURE_META,
    normalizeCulture,
    isStaticCloudHost,

    get baseOrigin() {
      return resolveBaseOrigin();
    },
    setBaseOrigin(newOrigin) {
      try {
        if (global.localStorage) {
          if (newOrigin && newOrigin.trim()) {
            global.localStorage.setItem(ORIGIN_STORAGE_KEY, newOrigin.trim().replace(/\/+$/, ''));
          } else {
            global.localStorage.removeItem(ORIGIN_STORAGE_KEY);
          }
        }
      } catch (_) {}
      baseOrigin = resolveBaseOrigin();
      return baseOrigin;
    },
    isOnline: false,

    getOutboxCount() {
      return getOutboxEvents().length;
    },

    getOutboxEvents,

    async flushClientOutbox() {
      const events = getOutboxEvents();
      if (!events.length) return { ok: true, applied_count: 0, remaining: 0 };
      try {
        const res = await requestJson('/api/v1/sync/client-outbox', {
          method: 'POST',
          body: JSON.stringify({ events })
        }, 12000);
        if (res && res.ok) {
          saveOutboxEvents([]);
        }
        return { ...res, remaining: getOutboxEvents().length };
      } catch (err) {
        return { ok: false, offline: true, remaining: events.length, error: String(err) };
      }
    },

    async health() {
      if (isStaticCloudHost()) {
        api.isOnline = false;
        return { ok: false, offline: true, staticCloudHost: true };
      }
      try {
        const res = await requestJson('/api/v1/health', { method: 'GET' }, 3000);
        api.isOnline = Boolean(res && res.ok);
        if (api.isOnline && getOutboxEvents().length > 0) {
          api.flushClientOutbox().catch(() => {});
        }
        return res;
      } catch (err) {
        api.isOnline = false;
        return { ok: false, offline: true, error: String(err) };
      }
    },

    async checkHealth() {
      const res = await api.health();
      return res && res.ok ? res : null;
    },

    async fetchAudit() {
      try {
        return await requestJson('/api/v1/admin/audit', { method: 'GET' }, 10000);
      } catch (_) {
        const st = await assembleOfflineStateFromShards(false);
        const totalCards = (st.allCards || st.cards || []).length;
        const totalSongs = (st.songs || []).length;
        const shardOk = totalSongs >= 6 && totalCards >= 196;
        return {
          ok: shardOk,
          offlineShardMode: true,
          schema_version: st.schema_version || '3.5.0',
          checks: [
            {
              check: 'offline_db_json_shard_parity',
              ok: shardOk,
              detail: `Offline Shards Active (${totalCards} cards, ${totalSongs} songs)`
            }
          ]
        };
      }
    },

    async fetchNetworkInfo() {
      try {
        return await requestJson('/api/v1/network-info', { method: 'GET' }, 3500);
      } catch (err) {
        const currentUrl = (global.location && global.location.href) ? global.location.href : `${resolveBaseOrigin()}/index.html`;
        return {
          ok: false,
          localhost_url: currentUrl,
          primary_lan_url: currentUrl,
          lan_urls: [currentUrl],
          error: String(err)
        };
      }
    },

    async fetchFullState(includeFormalPersonas = false) {
      try {
        const res = await requestJson(
          `/api/v1/state/full?include_formal_personas=${includeFormalPersonas ? 'true' : 'false'}`,
          { method: 'GET' },
          5500
        );
        api.isOnline = true;
        return res;
      } catch (_) {
        api.isOnline = false;
        return await assembleOfflineStateFromShards(includeFormalPersonas);
      }
    },

    async fetchArenas() {
      try {
        return await requestJson('/api/v1/arenas', { method: 'GET' }, 4500);
      } catch (_) {
        const st = await assembleOfflineStateFromShards(false);
        return st.arenas || [];
      }
    },

    async fetchAuditReport() {
      return await requestJson('/api/v1/admin/audit', { method: 'GET' }, 10000);
    },

    async fetchRegisterSwitcher(langCode = 'cs') {
      try {
        return await requestJson(`/api/v1/registers/${encodeURIComponent(langCode)}/switcher`, { method: 'GET' }, 4500);
      } catch (_) {
        return await assembleRegisterSwitcherFromShards(langCode);
      }
    },

    async fetchVocab(langCode = '', registerType = '') {
      try {
        const qs = new URLSearchParams();
        if (langCode) qs.set('lang_code', langCode);
        if (registerType) qs.set('register_type', registerType);
        const suffix = qs.toString() ? `?${qs.toString()}` : '';
        return await requestJson(`/api/v1/vocab${suffix}`, { method: 'GET' }, 4500);
      } catch (_) {
        const st = await assembleOfflineStateFromShards(true);
        let rows = st.vocab || [];
        if (langCode) rows = rows.filter(v => (v.lang_code || '').toLowerCase() === langCode.toLowerCase());
        if (registerType) rows = rows.filter(v => (v.register_type || '').toUpperCase() === registerType.toUpperCase());
        return { vocab: rows, false_friend_alerts: st.vocabFalseFriendAlerts || [], offlineShardMode: true };
      }
    },

    async fetchSongs(registerId = '', langCode = '') {
      try {
        const qs = new URLSearchParams();
        if (registerId) qs.set('register_id', registerId);
        if (langCode) qs.set('lang_code', langCode);
        const suffix = qs.toString() ? `?${qs.toString()}` : '';
        return await requestJson(`/api/v1/songs${suffix}`, { method: 'GET' }, 4500);
      } catch (_) {
        const st = await assembleOfflineStateFromShards(false);
        let songs = st.songs || [];
        if (registerId) songs = songs.filter(s => s.register_id === registerId);
        if (langCode) songs = songs.filter(s => (s.original_lang || '').toLowerCase().includes(langCode.toLowerCase()));
        return { songs, count: songs.length, offlineShardMode: true };
      }
    },

    async fetchSongFrequency(songUid = 'SONG_CZ_OVA_NOHAVICA', forceRefresh = false) {
      const cacheKey = String(songUid || '').trim().toLowerCase();
      if (!forceRefresh && frequencyResponseCache.has(cacheKey)) {
        return frequencyResponseCache.get(cacheKey);
      }
      try {
        const res = await requestJson(`/api/v1/songs/${encodeURIComponent(songUid)}/frequency`, { method: 'GET' }, 5000);
        if (res && Array.isArray(res.lyric_tokens)) {
          frequencyResponseCache.set(cacheKey, res);
        }
        return res;
      } catch (_) {
        const st = await assembleOfflineStateFromShards(false);
        const sMeta = (st.songs || []).find(item => item.uid === songUid) || (st.songs || [])[0] || {};
        let shard = null;
        try {
          shard = await fetchLocalLyricShard(sMeta.lyric_shard || sMeta.uid || songUid);
        } catch (__) {
          shard = null;
        }
        const mergedSong = { ...sMeta, ...(shard || {}) };
        const tokens = mergedSong.lyric_tokens || [];
        const payload = {
          song: mergedSong,
          lyric_tokens: tokens,
          graph_summary: {
            connected_vocab_count: new Set(tokens.map(t => t.vocab_uid).filter(Boolean)).size,
            connected_idiom_count: new Set(tokens.map(t => t.idiom_term).filter(Boolean)).size,
            connected_card_count: new Set(tokens.flatMap(t => t.connected_card_uids || [])).size
          },
          offlineShardMode: true
        };
        frequencyResponseCache.set(cacheKey, payload);
        return payload;
      }
    },

    async fetchLocalLyricShard(songUidOrPath) {
      return await fetchLocalLyricShard(songUidOrPath);
    },

    clearLyricShardCache(songUid = '') {
      clearLyricShardCache(songUid);
    },

    async fetchFrequencyLeaderboard(registerId = '', limit = 25) {
      try {
        const qs = new URLSearchParams();
        if (registerId) qs.set('register_id', registerId);
        if (limit) qs.set('limit', String(limit));
        const suffix = qs.toString() ? `?${qs.toString()}` : '';
        return await requestJson(`/api/v1/frequency/leaderboard${suffix}`, { method: 'GET' }, 5000);
      } catch (_) {
        const st = await assembleOfflineStateFromShards(false);
        const songList = st.songs || [];
        const hydratedSongs = await Promise.all(
          songList.map(async s => {
            if (Array.isArray(s.lyric_tokens) && s.lyric_tokens.length > 0) return s;
            try {
              const shard = await fetchLocalLyricShard(s.lyric_shard || s.uid);
              return { ...s, ...shard };
            } catch (__) {
              return s;
            }
          })
        );
        const tokens = [];
        hydratedSongs.forEach(s => {
          (s.lyric_tokens || []).forEach(lt => {
            if (!registerId || lt.register_id === registerId) {
              tokens.push({ ...lt, song_title: s.title, song_artist: s.artist });
            }
          });
        });
        tokens.sort((a, b) => (b.frequency_score - a.frequency_score) || (b.total_frequency - a.total_frequency));
        return { register_id: registerId || 'ALL', count: tokens.slice(0, limit).length, tokens: tokens.slice(0, limit), offlineShardMode: true };
      }
    },

    async reachAndIndexSongs(useAgentReach = true) {
      const res = await requestJson(
        `/api/v1/songs/reach-index?use_agent_reach=${useAgentReach ? 'true' : 'false'}`,
        { method: 'POST' },
        25000
      );
      clearLyricShardCache();
      return res;
    },

    async scaffoldPhrase(arg1 = {}, targetRegisterArg = 'CZ_OVA', anchorLangsArg = ['DE', 'RU', 'EN']) {
      let body;
      if (typeof arg1 === 'string') {
        body = {
          card_uid: null,
          text: arg1,
          target_register: targetRegisterArg,
          anchor_langs: (anchorLangsArg || ['DE', 'RU', 'EN']).map(s => String(s).toUpperCase())
        };
      } else {
        body = {
          card_uid: arg1.cardUid || arg1.card_uid || null,
          text: arg1.text || arg1.phrase || null,
          target_register: arg1.targetRegister || arg1.target_register || 'CZ_OVA',
          anchor_langs: (arg1.anchorLangs || arg1.anchor_langs || ['DE', 'RU', 'EN']).map(s => String(s).toUpperCase())
        };
      }
      return await requestJson(
        '/api/v1/bridges/scaffold',
        {
          method: 'POST',
          body: JSON.stringify(body)
        },
        15000
      );
    },

    async findBridgePath(fromRegister, toRegister, stage = 'CHAMELEON', arena = '') {
      const qs = new URLSearchParams({
        from_register: fromRegister,
        to_register: toRegister,
        stage
      });
      if (arena) qs.set('arena', arena);
      return await requestJson(`/api/v1/bridges/path?${qs.toString()}`, { method: 'GET' }, 10000);
    },

    async resolveConverse(opts = {}) {
      const registerId = opts.registerId || opts.register_id || 'CZ_OVA';
      const arena = opts.arena || 'terrace';
      const stage = opts.stage || 'COUNTERACT';
      const lensId = opts.lensId || opts.lens_id || 'DEADPAN';
      const anchorLangs = opts.anchorLangs || opts.anchor_langs || ['DE', 'RU', 'EN'];
      const qs = new URLSearchParams({
        register_id: registerId,
        arena,
        stage,
        lens_id: lensId,
        anchor_langs: Array.isArray(anchorLangs) ? anchorLangs.join(',') : String(anchorLangs)
      });
      return await requestJson(`/api/v1/converse/resolve?${qs.toString()}`, { method: 'GET' }, 10000);
    },

    async stylizeThought(opts = {}) {
      const body = {
        thought: opts.thought || opts.raw_thought || '',
        target_register: opts.targetRegister || opts.target_register || opts.register_id || 'CZ_OVA',
        arena: opts.arena || 'terrace',
        stage: opts.stage || 'COUNTERACT',
        lens_id: opts.lensId || opts.lens_id || 'FERGUSON',
        model: opts.model || null,
        fast_mode: Boolean(opts.fastMode || opts.fast_mode || (opts.model && String(opts.model).includes('4b'))),
        commit_mode: opts.commitMode || opts.commit_mode || 'stage',
        counters_state: opts.countersState || opts.counters_state || null
      };
      return await requestJson(
        '/api/v1/converse/stylize',
        {
          method: 'POST',
          body: JSON.stringify(body)
        },
        90000
      );
    },

    async gradeTransition(edgeId, score, sourceUid = null, targetUid = null) {
      const payload = {
        edge_id: edgeId,
        score: Number(score),
        source_uid: sourceUid,
        target_uid: targetUid
      };
      try {
        const res = await requestJson(
          '/api/v1/fsrs/grade',
          {
            method: 'POST',
            body: JSON.stringify(payload)
          },
          5000
        );
        api.isOnline = true;
        if (global.PolyglotFSRS) {
          global.PolyglotFSRS.recordGrade({
            edgeId: res?.edge_id || edgeId,
            cardUid: targetUid,
            score: Number(score),
            weight: typeof res?.weight === 'number' ? res.weight : undefined,
            stability: Number(res?.new_stability ?? res?.stability ?? 4.0),
            retrievability: Number(res?.retrievability ?? 95),
            drills: typeof res?.drills === 'number' ? res.drills : undefined,
            daysAgo: 0
          });
        }
        return res;
      } catch (err) {
        api.isOnline = false;
        const entry = enqueueOutboxEvent('grade', payload);
        if (global.PolyglotFSRS) {
          const existing = global.PolyglotFSRS.getRecord({ edgeId, cardUid: targetUid });
          const curStability = Number(existing?.stability || 4.0);
          const curWeight = Number(existing?.weight ?? 0.75);
          const sNum = Number(score);
          const factor = sNum === 5 ? 1.45 : sNum === 4 ? 1.25 : sNum === 3 ? 1.08 : sNum === 2 ? 0.72 : 0.55;
          const nextStability = Number(Math.max(1.2, curStability * factor).toFixed(2));
          const nextWeight = Number(Math.max(0.15, Math.min(0.99, curWeight + (sNum - 3) * 0.07)).toFixed(2));
          const nextRetr = sNum >= 4 ? 99 : sNum === 3 ? 91 : sNum === 2 ? 78 : 62;
          global.PolyglotFSRS.recordGrade({
            edgeId,
            cardUid: targetUid,
            score: sNum,
            weight: nextWeight,
            stability: nextStability,
            retrievability: nextRetr,
            drills: Number(existing?.drills || 1) + 1,
            daysAgo: 0
          });
        }
        return {
          ok: true,
          queued_offline: true,
          event_id: entry.id,
          outbox_count: getOutboxEvents().length,
          edge_id: edgeId,
          score: Number(score)
        };
      }
    },

    async gradeEdge(edgeId, score, sourceUid = null, targetUid = null) {
      return await api.gradeTransition(edgeId, score, sourceUid, targetUid);
    },

    async commitNode(payload = {}) {
      const normalized = {
        uid: payload.uid || null,
        register_id: payload.register_id || payload.registerId || 'CZ_OVA',
        stage: payload.stage || 'COUNTERACT',
        arena: normalizeArenaId(payload.arena),
        lens_id: payload.lens_id || payload.lensId || null,
        text: payload.text || payload.text_html || '',
        idiom_term: payload.idiom_term || payload.idiomTerm || null,
        idiom_origin: payload.idiom_origin || 'Atelier Workbench Addition',
        idiom_meaning: payload.idiom_meaning || 'High-rapport regional marker',
        delivery_cue: payload.delivery_cue || payload.idiom_delivery || 'Grounded peer inflection',
        cousin_term: payload.cousin_term || payload.idiom_cousin || null,
        connect_from_uid: payload.connect_from_uid || null,
        counters_state: payload.counters_state || null,
        phonetics: payload.phonetics || '',
        english_gloss: payload.english_gloss || ''
      };
      try {
        const res = await requestJson(
          '/api/v1/nodes/commit',
          {
            method: 'POST',
            body: JSON.stringify(normalized)
          },
          10000
        );
        api.isOnline = true;
        return res;
      } catch (err) {
        api.isOnline = false;
        const entry = enqueueOutboxEvent('commit_node', normalized);
        return {
          ok: true,
          queued_offline: true,
          event_id: entry.id,
          outbox_count: getOutboxEvents().length,
          card: normalized
        };
      }
    },

    async approveWebhook(webhookId) {
      return await requestJson(
        `/api/v1/webhooks/${encodeURIComponent(webhookId)}/approve`,
        { method: 'POST' },
        15000
      );
    }
  };

  // =========================================================================
  // ADAPTIVE EMBEDDED MODE DETECTION (Slim Chrome Inside index.html)
  // =========================================================================
  const isEmbeddedFrame = (() => {
    try {
      return (global.self !== global.top) || /[?&]embed=1/.test(String(global.location?.search || ''));
    } catch (_) {
      return true;
    }
  })();

  const injectGlobalMobileCleanCss = () => {
    if (!global.document || global.document.getElementById('polyglot-mobile-clean-css')) return;
    const st = global.document.createElement('style');
    st.id = 'polyglot-mobile-clean-css';
    st.textContent = `
      html, body { overflow-x: clip; max-width: 100%; -webkit-overflow-scrolling: touch; overscroll-behavior-y: contain; }
      .no-scrollbar::-webkit-scrollbar { display: none; }
      .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      @media (max-width: 767px) {
        html.polyglot-embedded .embed-compact-main { padding-left: 0.65rem !important; padding-right: 0.65rem !important; padding-bottom: 1.5rem !important; }
        button:not(.m3-compact-btn):not(.dial-carousel-item):not(.hub-dial-item):not([class*="w-[18px]"]):not([data-lyric-token]):not([data-beat-step]):not(.slang-token) { min-height: 44px; }
      }
    `;
    (global.document.head || global.document.documentElement).appendChild(st);
  };
  if (global.document) {
    injectGlobalMobileCleanCss();
    if (global.document.readyState === 'loading') {
      global.document.addEventListener('DOMContentLoaded', injectGlobalMobileCleanCss, { once: true });
    }
  }

  if (isEmbeddedFrame && global.document && global.document.documentElement) {
    global.document.documentElement.classList.add('polyglot-embedded');
    const injectEmbeddedCss = () => {
      if (global.document.getElementById('polyglot-embedded-css')) return;
      const st = global.document.createElement('style');
      st.id = 'polyglot-embedded-css';
      st.textContent = `
        html.polyglot-embedded [data-embed-hide="true"] { display: none !important; }
        html.polyglot-embedded .embed-compact-main { padding-top: 0.75rem !important; padding-bottom: 1rem !important; }
        html.polyglot-embedded .embed-no-sticky-brand { padding-top: 0.35rem !important; padding-bottom: 0.35rem !important; }
      `;
      (global.document.head || global.document.documentElement).appendChild(st);
    };
    injectEmbeddedCss();
    if (global.document.readyState === 'loading') {
      global.document.addEventListener('DOMContentLoaded', injectEmbeddedCss, { once: true });
    }
  }

  // =========================================================================
  // CROSS-APP GLOBAL CONTEXT SYNC BUS (PolyglotSyncBus)
  // Keeps active Culture (CZ_OVA, AT_VIE, RU_ALA, EN_YYC, ES_SOT), Arena, and
  // deep-link handoffs synchronized across index.html and the 3 core Studio views.
  // =========================================================================
  const LAST_APP_STORAGE_KEY = 'polyglot_suite_last_app_v36';
  let remoteApplyDepth = 0;
  let initialContextApplied = false;
  let lastBroadcastKey = '';
  let bcChannel = null;
  try {
    if (typeof global.BroadcastChannel === 'function') {
      bcChannel = new global.BroadcastChannel('polyglot_sync_bus_v34');
    }
  } catch (_) {}

  function runWithoutBroadcast(fn) {
    remoteApplyDepth += 1;
    try {
      const res = fn();
      if (res && typeof res.then === 'function') {
        return res.finally(() => {
          remoteApplyDepth = Math.max(0, remoteApplyDepth - 1);
        });
      }
      remoteApplyDepth = Math.max(0, remoteApplyDepth - 1);
      return res;
    } catch (err) {
      remoteApplyDepth = Math.max(0, remoteApplyDepth - 1);
      throw err;
    }
  }

  function getSavedContext() {
    try {
      const raw = global.localStorage && global.localStorage.getItem(CONTEXT_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        const c = normalizeCulture(parsed.registerId || parsed.langCode);
        return {
          ...c,
          arena: parsed.arena || 'terrace',
          subview: parsed.subview || null,
          trackIdx: parsed.trackIdx !== undefined ? parsed.trackIdx : null,
          updatedAt: parsed.updatedAt || 0
        };
      }
    } catch (_) {}
    return { ...CULTURE_META.CZ_OVA, arena: 'terrace', subview: null, trackIdx: null, updatedAt: 0 };
  }

  function resolveLegacyAppRoute(appUrl, subview = null) {
    const clean = String(appUrl || '').split('?')[0];
    const mapped = LEGACY_APP_ROUTES[clean];
    if (mapped) {
      return {
        appUrl: mapped.appUrl,
        subview: subview || mapped.subview || null
      };
    }
    return { appUrl: clean || appUrl, subview: subview || null };
  }

  function broadcastContext(partial = {}) {
    if (remoteApplyDepth > 0) return getSavedContext();
    const prev = getSavedContext();
    const hasCulture = Boolean(partial.culture || partial.registerId || partial.langCode);
    const culture = partial.culture
      ? normalizeCulture(partial.culture)
      : normalizeCulture(partial.registerId || partial.langCode || prev.registerId);
    let nextTrackIdx = prev.trackIdx ?? null;
    if (partial.trackIdx !== undefined) {
      nextTrackIdx = partial.trackIdx;
    } else if (hasCulture && prev.trackIdx === 5) {
      // Clear track 5 (WEEKND) override when user explicitly switches to a regional culture
      nextTrackIdx = null;
    }
    const nextCtx = {
      ...culture,
      arena: partial.arena ? normalizeArenaId(partial.arena) : (prev.arena || 'terrace'),
      subview: partial.subview !== undefined ? partial.subview : null,
      trackIdx: nextTrackIdx,
      updatedAt: Date.now()
    };

    const dedupKey = `${nextCtx.registerId}|${nextCtx.arena}|${nextCtx.subview || ''}|${nextCtx.trackIdx ?? ''}`;
    if (dedupKey === lastBroadcastKey && (partial.subview === null || partial.subview === undefined) && !partial.force) {
      return nextCtx;
    }
    lastBroadcastKey = dedupKey;

    try {
      if (global.localStorage) {
        global.localStorage.setItem(CONTEXT_STORAGE_KEY, JSON.stringify(nextCtx));
      }
    } catch (_) {}

    const msg = { type: 'POLYGLOT_CONTEXT_SYNC', context: nextCtx };
    try {
      if (bcChannel) bcChannel.postMessage(msg);
    } catch (_) {}
    try {
      if (global.parent && global.parent !== global) {
        global.parent.postMessage(msg, '*');
      }
    } catch (_) {}
    try {
      const frame = global.document && global.document.getElementById('suite-frame');
      if (frame && frame.contentWindow) {
        frame.contentWindow.postMessage(msg, '*');
      }
    } catch (_) {}
    try {
      if (typeof global.dispatchEvent === 'function') {
        global.dispatchEvent(new CustomEvent('polyglot:context-changed', { detail: nextCtx }));
      }
    } catch (_) {}

    return nextCtx;
  }

  function navigateApp(appUrl, opts = {}) {
    if (!appUrl) return;
    const resolved = resolveLegacyAppRoute(appUrl, opts.subview || null);
    const nextCtx = broadcastContext({
      registerId: opts.registerId,
      langCode: opts.langCode,
      culture: opts.culture,
      arena: opts.arena,
      subview: resolved.subview,
      trackIdx: opts.trackIdx,
      force: true
    });
    try {
      if (global.localStorage) {
        global.localStorage.setItem(LAST_APP_STORAGE_KEY, resolved.appUrl);
      }
    } catch (_) {}
    if (isEmbeddedFrame && global.parent && global.parent !== global) {
      try {
        global.parent.postMessage({
          type: 'POLYGLOT_NAVIGATE_APP',
          appUrl: resolved.appUrl,
          context: nextCtx
        }, '*');
        return;
      } catch (_) {}
    }
    if (typeof global.loadApp === 'function') {
      global.loadApp(resolved.appUrl, nextCtx);
    } else if (global.location) {
      global.location.href = resolved.appUrl;
    }
  }

  function applyContextToCurrentPage(ctx) {
    if (!ctx || !global.document) return;
    initialContextApplied = true;
    const c = normalizeCulture(ctx.registerId || ctx.langCode);
    return runWithoutBroadcast(() => {
      try {
        // 1. Atelier v3.1 (selectPersona)
        if (typeof global.selectPersona === 'function') {
          const atelierState = typeof global.getAtelierState === 'function' ? global.getAtelierState() : global.state;
          const curLang = atelierState && atelierState.activeLang;
          const targetKey = (global.PERSONAS && global.PERSONAS[c.lowerKey]) ? c.lowerKey : c.registerId;
          if (curLang !== targetKey) {
            global.selectPersona(targetKey);
          }
        }
        // 2. Audio-Rhythm legacy (loadPersona + selectV45Anthem)
        if (typeof global.loadPersona === 'function') {
          global.loadPersona(c.registerId);
        }
        if (typeof global.selectV45Anthem === 'function') {
          global.selectV45Anthem(c.anthemIdx);
        }
        // 3. Regional Lyric Flashcards (selectTrack) — preserve Track 5 (WEEKND) when active
        if (typeof global.selectTrack === 'function') {
          const anthemSt = typeof global.getAnthemState === 'function' ? global.getAnthemState() : { currentIdx: global.currentIdx };
          const targetIdx = ctx.trackIdx === 5 ? 5 : c.anthemIdx;
          if (anthemSt.currentIdx !== targetIdx) {
            global.selectTrack(targetIdx, { preserveArena: Boolean(ctx.arena) });
          }
        }
        // 4. 5-Lang Register Switcher (Alpine x-data component)
        const alpineRoot = global.document.querySelector('[x-data]');
        if (alpineRoot && alpineRoot._x_dataStack && alpineRoot._x_dataStack[0]) {
          const scope = alpineRoot._x_dataStack[0];
          if (typeof scope.selectLang === 'function' && scope.activeLang !== c.langCode) {
            scope.selectLang(c.langCode);
          }
        }
        // 5. Sync active 8-Arena room when supported
        if (ctx.arena) {
          const normArena = normalizeArenaId(ctx.arena);
          if (typeof global.changeArena === 'function') {
            const atelierState = typeof global.getAtelierState === 'function' ? global.getAtelierState() : global.state;
            if (!atelierState || atelierState.activeArena !== normArena) {
              global.changeArena(normArena);
            }
          } else if (typeof global.selectArena === 'function') {
            global.selectArena(normArena);
          } else if (typeof global.selectLyricArena === 'function') {
            const anthemSt = typeof global.getAnthemState === 'function' ? global.getAnthemState() : { activeArenaId: global.activeArenaId };
            if (anthemSt.activeArenaId !== normArena) {
              global.selectLyricArena(normArena);
            }
          }
        }
        // 6. Optional cross-app subview deep-link (only when explicitly passed)
        if (ctx.subview) {
          if (typeof global.switchMode === 'function') {
            global.switchMode(ctx.subview);
          } else if (typeof global.switchView === 'function') {
            global.switchView(ctx.subview);
          } else if (typeof global.setStudioMode === 'function') {
            global.setStudioMode(ctx.subview);
          }
        }
      } catch (_) {}
    });
  }

  function autoBindPageFunctions() {
    if (!global.window || !global.document) return;

    // Hook selectPersona (Atelier v3.1)
    if (typeof global.selectPersona === 'function' && !global.selectPersona._polyglotHooked) {
      const orig = global.selectPersona;
      const wrapped = function (id, ...rest) {
        const res = orig.apply(this, [id, ...rest]);
        if (remoteApplyDepth === 0) broadcastContext({ culture: id });
        return res;
      };
      wrapped._polyglotHooked = true;
      global.selectPersona = wrapped;
    }

    // Hook loadPersona (Audio-Rhythm legacy)
    if (typeof global.loadPersona === 'function' && !global.loadPersona._polyglotHooked) {
      const orig = global.loadPersona;
      const wrapped = function (id, ...rest) {
        const res = orig.apply(this, [id, ...rest]);
        if (remoteApplyDepth === 0 && id && String(id).toUpperCase() !== 'WEEKND') {
          broadcastContext({ culture: id });
        }
        return res;
      };
      wrapped._polyglotHooked = true;
      global.loadPersona = wrapped;
    }

    // Hook selectTrack (Regional Lyric Flashcards)
    if (typeof global.selectTrack === 'function' && !global.selectTrack._polyglotHooked) {
      const orig = global.selectTrack;
      const idxMap = ['CZ_OVA', 'AT_VIE', 'RU_ALA', 'EN_YYC', 'ES_SOT'];
      const wrapped = function (idx, ...rest) {
        const res = orig.apply(this, [idx, ...rest]);
        if (remoteApplyDepth === 0) {
          if (idx === 5) {
            broadcastContext({ trackIdx: 5 });
          } else if (idxMap[idx]) {
            broadcastContext({ culture: idxMap[idx], trackIdx: null });
          }
        }
        return res;
      };
      wrapped._polyglotHooked = true;
      global.selectTrack = wrapped;
    }

    // Hook selectV45Anthem (Audio-Rhythm legacy)
    if (typeof global.selectV45Anthem === 'function' && !global.selectV45Anthem._polyglotHooked) {
      const orig = global.selectV45Anthem;
      const idxMap = ['CZ_OVA', 'AT_VIE', 'RU_ALA', 'EN_YYC', 'ES_SOT'];
      const wrapped = function (idx, ...rest) {
        const res = orig.apply(this, [idx, ...rest]);
        if (remoteApplyDepth === 0 && idxMap[idx]) {
          broadcastContext({ culture: idxMap[idx] });
        }
        return res;
      };
      wrapped._polyglotHooked = true;
      global.selectV45Anthem = wrapped;
    }

    // Hook Alpine selectLang (5-Lang Register Switcher)
    const alpineRoot = global.document.querySelector('[x-data]');
    if (alpineRoot && alpineRoot._x_dataStack && alpineRoot._x_dataStack[0]) {
      const scope = alpineRoot._x_dataStack[0];
      if (typeof scope.selectLang === 'function' && !scope.selectLang._polyglotHooked) {
        const orig = scope.selectLang.bind(scope);
        const wrapped = async function (code, ...rest) {
          const fromRemote = remoteApplyDepth > 0;
          const res = await orig(code, ...rest);
          if (!fromRemote) broadcastContext({ culture: code });
          return res;
        };
        wrapped._polyglotHooked = true;
        scope.selectLang = wrapped;
      }
    }

    // Hook changeArena / selectArena / selectLyricArena so 8-Arena room stays synced across Atelier & Anthems
    if (typeof global.changeArena === 'function' && !global.changeArena._polyglotHooked) {
      const orig = global.changeArena;
      const wrapped = function (arenaId, ...rest) {
        const res = orig.apply(this, [arenaId, ...rest]);
        if (remoteApplyDepth === 0 && arenaId) broadcastContext({ arena: arenaId });
        return res;
      };
      wrapped._polyglotHooked = true;
      global.changeArena = wrapped;
    }
    if (typeof global.selectArena === 'function' && !global.selectArena._polyglotHooked) {
      const orig = global.selectArena;
      const wrapped = function (arenaId, ...rest) {
        const res = orig.apply(this, [arenaId, ...rest]);
        if (remoteApplyDepth === 0 && arenaId) broadcastContext({ arena: arenaId });
        return res;
      };
      wrapped._polyglotHooked = true;
      global.selectArena = wrapped;
    }
    if (typeof global.selectLyricArena === 'function' && !global.selectLyricArena._polyglotHooked) {
      const orig = global.selectLyricArena;
      const wrapped = function (arenaId, ...rest) {
        const res = orig.apply(this, [arenaId, ...rest]);
        if (remoteApplyDepth === 0 && arenaId) broadcastContext({ arena: arenaId });
        return res;
      };
      wrapped._polyglotHooked = true;
      global.selectLyricArena = wrapped;
    }

    // Apply initial context stored across tabs ONLY ONCE (prevents 550ms late-boot reset bug)
    if (!initialContextApplied) {
      const initialCtx = getSavedContext();
      if (initialCtx && initialCtx.updatedAt > 0) {
        applyContextToCurrentPage(initialCtx);
      } else {
        initialContextApplied = true;
      }
    }
  }

  function broadcastFsrsSync(store) {
    const msg = { type: 'POLYGLOT_FSRS_SYNC', store };
    try {
      if (bcChannel) bcChannel.postMessage(msg);
    } catch (_) {}
    try {
      if (global.parent && global.parent !== global) {
        global.parent.postMessage(msg, '*');
      }
    } catch (_) {}
    try {
      const frame = global.document && global.document.getElementById('suite-frame');
      if (frame && frame.contentWindow) {
        frame.contentWindow.postMessage(msg, '*');
      }
    } catch (_) {}
    try {
      if (typeof global.dispatchEvent === 'function') {
        global.dispatchEvent(new CustomEvent('polyglot:fsrs-updated', { detail: store }));
      }
    } catch (_) {}
  }

  function handleIncomingBusMessage(data) {
    if (!data || !data.type) return;
    if (data.type === 'POLYGLOT_CONTEXT_SYNC' && data.context) {
      applyContextToCurrentPage(data.context);
      if (typeof global.dispatchEvent === 'function') {
        global.dispatchEvent(new CustomEvent('polyglot:context-changed', { detail: data.context }));
      }
    } else if (data.type === 'POLYGLOT_TAB_ACTIVATED') {
      if (data.context) {
        applyContextToCurrentPage(data.context);
      }
      if (typeof global.dispatchEvent === 'function') {
        global.dispatchEvent(new CustomEvent('polyglot:tab-activated', { detail: data.context || {} }));
        global.dispatchEvent(new CustomEvent('polyglot:fsrs-updated', { detail: readUnifiedFsrsStore() }));
      }
    } else if (data.type === 'POLYGLOT_FSRS_SYNC' && data.store) {
      const merged = mergeFsrsStore(data.store);
      if (typeof global.dispatchEvent === 'function') {
        global.dispatchEvent(new CustomEvent('polyglot:fsrs-updated', { detail: merged }));
      }
      try {
        const frame = global.document && global.document.getElementById('suite-frame');
        if (frame && frame.contentWindow) {
          frame.contentWindow.postMessage({ type: 'POLYGLOT_FSRS_SYNC', store: merged }, '*');
        }
      } catch (_) {}
    }
  }

  if (global.window) {
    global.window.addEventListener('message', (e) => {
      if (e && e.data) handleIncomingBusMessage(e.data);
    });

    if (bcChannel) {
      bcChannel.onmessage = (e) => {
        if (e && e.data) handleIncomingBusMessage(e.data);
      };
    }

    if (global.document && global.document.readyState !== 'loading') {
      autoBindPageFunctions();
    }
    global.window.addEventListener('DOMContentLoaded', () => {
      autoBindPageFunctions();
      setTimeout(autoBindPageFunctions, 120);
      setTimeout(autoBindPageFunctions, 550);
    });
  }

  // =========================================================================
  // MOBILE-WEB ERGONOMICS HELPER (WebAudio Auto-Unlock, Android TTS, Touch Swipe, Haptics)
  // =========================================================================
  const TTS_LOCALE_MAP = {
    CZ_OVA: ['cs-CZ', 'cs'],
    CZ_STD: ['cs-CZ', 'cs'],
    CS: ['cs-CZ', 'cs'],
    AT_VIE: ['de-AT', 'de-DE', 'de'],
    DE_STD: ['de-DE', 'de-AT', 'de'],
    DE: ['de-DE', 'de-AT', 'de'],
    RU_ALA: ['ru-RU', 'ru'],
    RU_STD: ['ru-RU', 'ru'],
    RU: ['ru-RU', 'ru'],
    EN_YYC: ['en-CA', 'en-US', 'en-GB', 'en'],
    EN_EXEC: ['en-US', 'en-CA', 'en-GB', 'en'],
    EN_STD: ['en-US', 'en-CA', 'en'],
    EN: ['en-US', 'en-CA', 'en'],
    WEEKND: ['en-CA', 'en-US', 'en'],
    ES_SOT: ['es-ES', 'es-MX', 'es'],
    ES_STD: ['es-ES', 'es-MX', 'es'],
    ES: ['es-ES', 'es']
  };
  let cachedVoices = [];
  let pendingSpeakTimer = null;

  function refreshSpeechVoices() {
    try {
      if (global.speechSynthesis && typeof global.speechSynthesis.getVoices === 'function') {
        const list = global.speechSynthesis.getVoices();
        if (Array.isArray(list) && list.length) cachedVoices = list;
      }
    } catch (_) {}
  }
  if (global.window && 'speechSynthesis' in global.window) {
    refreshSpeechVoices();
    try {
      global.speechSynthesis.addEventListener?.('voiceschanged', refreshSpeechVoices);
    } catch (_) {}
  }

  function pickVoiceForRegister(regId) {
    refreshSpeechVoices();
    const key = String(regId || '').trim().toUpperCase();
    const prefs = TTS_LOCALE_MAP[key] || ['en-US', 'en'];
    for (const loc of prefs) {
      const exact = cachedVoices.find(v => String(v.lang || '').toLowerCase() === loc.toLowerCase());
      if (exact) return { voice: exact, lang: exact.lang || loc };
      const prefix = loc.split('-')[0].toLowerCase();
      const partial = cachedVoices.find(v => String(v.lang || '').toLowerCase().startsWith(prefix));
      if (partial) return { voice: partial, lang: partial.lang || loc };
    }
    return { voice: null, lang: prefs[0] || 'en-US' };
  }

  let audioUnlocked = false;
  function unlockWebAudioOnce() {
    if (audioUnlocked) return;
    try {
      if (global.Tone && typeof global.Tone.start === 'function') {
        global.Tone.start().then(() => { audioUnlocked = true; }).catch(() => {});
      } else {
        audioUnlocked = true;
      }
    } catch (_) {}
  }

  if (global.window && global.document) {
    ['pointerdown', 'touchend', 'keydown'].forEach(evName => {
      global.window.addEventListener(evName, unlockWebAudioOnce, { passive: true, once: false });
    });
  }

  const mobileHelper = {
    haptic(ms = 12) {
      try {
        if (global.navigator && typeof global.navigator.vibrate === 'function') {
          global.navigator.vibrate(ms);
        }
      } catch (_) {}
    },

    speak(text, regId = 'CZ_OVA', opts = {}) {
      const clean = String(text || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
      if (!clean) return false;
      mobileHelper.haptic(8);
      try {
        if (!('speechSynthesis' in global)) return false;
        const synth = global.speechSynthesis;
        const { voice, lang } = pickVoiceForRegister(regId);
        const startSpeak = () => {
          try {
            const utter = new global.SpeechSynthesisUtterance(clean);
            utter.lang = lang;
            if (voice) utter.voice = voice;
            utter.rate = Number.isFinite(Number(opts.rate))
              ? Number(opts.rate)
              : (global.PolyglotVoiceShadow && typeof global.PolyglotVoiceShadow.getSpeechRate === 'function'
                ? global.PolyglotVoiceShadow.getSpeechRate()
                : 0.95);
            utter.pitch = Number.isFinite(Number(opts.pitch)) ? Number(opts.pitch) : 1.0;
            synth.speak(utter);
          } catch (_) {}
        };
        if (pendingSpeakTimer) {
          clearTimeout(pendingSpeakTimer);
          pendingSpeakTimer = null;
        }
        // Android Chrome drops speech when cancel() and speak() execute in the same tick
        if (synth.speaking || synth.pending) {
          synth.cancel();
          pendingSpeakTimer = setTimeout(() => {
            pendingSpeakTimer = null;
            startSpeak();
          }, 45);
        } else {
          startSpeak();
        }
        return true;
      } catch (_) {
        return false;
      }
    },

    stopSpeak() {
      if (pendingSpeakTimer) {
        clearTimeout(pendingSpeakTimer);
        pendingSpeakTimer = null;
      }
      try {
        if ('speechSynthesis' in global) global.speechSynthesis.cancel();
      } catch (_) {}
    },

    attachSwipe(element, { onSwipeLeft, onSwipeRight, threshold = 48 } = {}) {
      if (!element) return;
      let startX = 0;
      let startY = 0;
      let tracking = false;

      element.addEventListener('touchstart', (e) => {
        if (!e.touches || e.touches.length !== 1) return;
        startX = e.touches[0].clientX;
        startY = e.touches[0].clientY;
        tracking = true;
      }, { passive: true });

      element.addEventListener('touchend', (e) => {
        if (!tracking || !e.changedTouches || e.changedTouches.length === 0) return;
        tracking = false;
        const dx = e.changedTouches[0].clientX - startX;
        const dy = e.changedTouches[0].clientY - startY;
        if (Math.abs(dx) >= threshold && Math.abs(dx) > Math.abs(dy) * 1.35) {
          mobileHelper.haptic(10);
          if (dx < 0 && typeof onSwipeLeft === 'function') onSwipeLeft();
          if (dx > 0 && typeof onSwipeRight === 'function') onSwipeRight();
        }
      }, { passive: true });
    }
  };

  const CHANNEL_SCORE_MAP = { 5: 95, 4: 85, 3: 72, 2: 50, 1: 30 };

  function evaluateGradePolicy({ score = 3, latencyMs = null, hintUsed = false, verifiedBy = 'self' } = {}) {
    const rawScore = Math.max(1, Math.min(5, Math.round(Number(score) || 3)));
    let effectiveScore = rawScore;
    const capReasons = [];
    let stabilityMultCap = null;

    const hasLatency = latencyMs !== null && latencyMs !== undefined && Number.isFinite(Number(latencyMs));
    const cleanLatency = hasLatency ? Math.max(0, Math.round(Number(latencyMs))) : null;
    if (cleanLatency !== null) {
      if (cleanLatency > 6000 && effectiveScore > 2) {
        effectiveScore = 2;
        capReasons.push('Latency > 6s (capped at 2)');
      } else if (cleanLatency > 3000 && effectiveScore > 3) {
        effectiveScore = 3;
        capReasons.push('Latency > 3s (capped at 3)');
      }
    }
    if (hintUsed === true) {
      if (effectiveScore > 3) {
        effectiveScore = 3;
      }
      stabilityMultCap = 1.10;
      capReasons.push('Peek/Hint used');
    }

    return {
      rawScore,
      effectiveScore,
      capped: effectiveScore < rawScore || stabilityMultCap !== null,
      capReason: capReasons.join(' · '),
      stabilityMultCap,
      latencyMs: cleanLatency,
      hintUsed: Boolean(hintUsed),
      verifiedBy: String(verifiedBy || 'self')
    };
  }

  const fsrsHelper = {
    STORAGE_KEY: UNIFIED_FSRS_STORAGE_KEY,
    readAll: readUnifiedFsrsStore,
    evaluateGradePolicy,
    getRecord({ edgeId = null, cardUid = null } = {}) {
      const store = readUnifiedFsrsStore();
      const raw = (edgeId && store.byEdgeId[edgeId]) || (cardUid && store.byCardUid[cardUid]) || null;
      return raw ? computeDynamicFsrsState(raw) : null;
    },
    computeDynamicState: computeDynamicFsrsState,
    getProofStats() {
      const store = readUnifiedFsrsStore();
      const recs = Object.values(store.byEdgeId || {});
      const latencies = recs
        .map(r => r && Number(r.latencyMs))
        .filter(n => Number.isFinite(n) && n > 0)
        .sort((a, b) => a - b);
      const mid = latencies.length ? latencies[Math.floor(latencies.length / 2)] : null;
      return {
        totalEdges: recs.length,
        mouthVerifiedCount: recs.filter(r => r && (r.verifiedBy === 'mic' || (r.channels && r.channels.mouth >= 70))).length,
        fieldVerifiedCount: recs.filter(r => r && (r.verifiedBy === 'field' || (r.channels && r.channels.field >= 70))).length,
        noiseVerifiedCount: recs.filter(r => r && r.noiseVerified === true).length,
        medianLatencyMs: mid
      };
    },
    recordGrade({
      edgeId = null,
      cardUid = null,
      score = 3,
      weight = undefined,
      stability = undefined,
      retrievability = undefined,
      drills = undefined,
      daysAgo = 0,
      latencyMs = null,
      hintUsed = false,
      verifiedBy = 'self',
      channel = null,
      f0DeltaSt = null,
      noiseVerified = false
    } = {}) {
      const store = readUnifiedFsrsStore();
      const prev = (edgeId && store.byEdgeId[edgeId]) || (cardUid && store.byCardUid[cardUid]) || {};
      const policy = evaluateGradePolicy({ score, latencyMs, hintUsed, verifiedBy });
      const effScore = policy.effectiveScore;

      const prevWeight = typeof prev.weight === 'number' ? prev.weight : 0.72;
      const prevStability = typeof prev.stability === 'number' && prev.stability > 0 ? prev.stability : 4.0;

      const computedWeight = weight !== undefined && !policy.capped
        ? Number(weight)
        : Number(Math.max(0.15, Math.min(0.99, prevWeight + (effScore - 3) * 0.07)).toFixed(2));

      const mult = effScore === 5 ? 1.85 : effScore === 4 ? 1.45 : effScore === 3 ? 1.20 : effScore === 2 ? 0.72 : 0.45;
      let nextStability = stability !== undefined && !policy.capped
        ? Number(stability)
        : Number(Math.max(1.2, prevStability * mult).toFixed(2));
      if (policy.stabilityMultCap !== null) {
        const capVal = Number((prevStability * policy.stabilityMultCap).toFixed(2));
        if (nextStability > capVal) nextStability = Math.max(1.2, capVal);
      }

      const nextRetr = retrievability !== undefined && !policy.capped
        ? Number(retrievability)
        : (effScore >= 4 ? 99 : effScore === 3 ? 91 : effScore === 2 ? 78 : 62);

      const resolvedChannel = channel || (
        verifiedBy === 'field' ? 'field' :
        verifiedBy === 'mic' ? 'mouth' :
        verifiedBy === 'cloze' ? 'cloze' :
        verifiedBy === 'ear' ? 'ear' : 'self'
      );

      const channels = {
        ear: 0,
        cloze: 0,
        mouth: 0,
        field: 0,
        ...(prev.channels || {})
      };
      if (['ear', 'cloze', 'mouth', 'field'].includes(resolvedChannel)) {
        const targetCh = CHANNEL_SCORE_MAP[effScore] || 72;
        const prevCh = Number(channels[resolvedChannel] || 0);
        channels[resolvedChannel] = effScore >= 3
          ? Math.max(prevCh, targetCh)
          : Math.min(prevCh || targetCh, targetCh);
      }

      const proofTier =
        channels.field >= 80 ? 'field' :
        channels.mouth >= 80 ? 'mouth' :
        channels.cloze >= 80 ? 'cloze' :
        channels.ear >= 80 ? 'ear' : 'self';

      const rec = {
        edgeId: edgeId || prev.edgeId || null,
        cardUid: cardUid || prev.cardUid || null,
        lastGrade: effScore,
        rawGrade: policy.rawScore,
        capReason: policy.capReason || '',
        weight: computedWeight,
        stability: nextStability,
        retrievability: nextRetr,
        drills: drills !== undefined ? Number(drills) : Number(prev.drills || 0) + 1,
        daysAgo: Number(daysAgo ?? 0),
        latencyMs: policy.latencyMs,
        hintUsed: policy.hintUsed,
        verifiedBy: policy.verifiedBy,
        f0DeltaSt: f0DeltaSt !== null && f0DeltaSt !== undefined && Number.isFinite(Number(f0DeltaSt)) ? Number(f0DeltaSt) : (prev.f0DeltaSt ?? null),
        noiseVerified: Boolean(noiseVerified || prev.noiseVerified),
        channels,
        proofTier,
        updatedAt: new Date().toISOString()
      };
      if (rec.edgeId) store.byEdgeId[rec.edgeId] = rec;
      if (rec.cardUid) store.byCardUid[rec.cardUid] = rec;
      store.updatedAt = Date.now();
      writeUnifiedFsrsStore(store);
      appendReviewEventToVault({
        edgeId: rec.edgeId,
        cardUid: rec.cardUid,
        score: rec.lastGrade,
        rawScore: rec.rawGrade,
        stability: rec.stability,
        retrievability: rec.retrievability,
        drills: rec.drills,
        latencyMs: rec.latencyMs,
        hintUsed: rec.hintUsed,
        verifiedBy: rec.verifiedBy,
        channel: resolvedChannel,
        channels: rec.channels,
        proofTier: rec.proofTier,
        noiseVerified: rec.noiseVerified,
        f0DeltaSt: rec.f0DeltaSt,
        ts: rec.updatedAt
      });
      broadcastFsrsSync(store);
      return rec;
    },
    overlayEdges: overlayEdgesWithFsrs,
    mergeStore: mergeFsrsStore
  };

  // =========================================================================
  // UNIFIED PORTABLE USER VAULT (PolyglotUserVault) + APPEND-ONLY EVENT LOG
  // =========================================================================
  let lastStorageWarning = null;

  function readJsonStorage(key, fallback) {
    try {
      if (!global.localStorage) return fallback;
      const raw = global.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function writeJsonStorage(key, value) {
    try {
      if (global.localStorage) {
        global.localStorage.setItem(key, JSON.stringify(value));
      }
      return true;
    } catch (err) {
      lastStorageWarning = (err && (err.name || err.message)) || 'Storage quota exceeded';
      try {
        global.dispatchEvent?.(new CustomEvent('polyglot:storage-warning', { detail: { key, warning: lastStorageWarning } }));
      } catch (_) {}
      return false;
    }
  }

  function getVaultDeviceId() {
    try {
      if (!global.localStorage) return 'dev_ephemeral';
      let id = global.localStorage.getItem(VAULT_DEVICE_KEY);
      if (!id) {
        id = `dev_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
        global.localStorage.setItem(VAULT_DEVICE_KEY, id);
      }
      return id;
    } catch (_) {
      return 'dev_ephemeral';
    }
  }

  function createEmptyVault() {
    return {
      vaultFormat: 'polyglot-user-vault',
      schemaVersion: '1.0',
      deviceId: getVaultDeviceId(),
      reviewEvents: [],
      lyricRemixes: [],
      fieldCaptures: [],
      updatedAt: new Date().toISOString()
    };
  }

  function readUserVault() {
    const parsed = readJsonStorage(VAULT_STORAGE_KEY, null);
    if (!parsed || typeof parsed !== 'object') return createEmptyVault();
    return {
      vaultFormat: 'polyglot-user-vault',
      schemaVersion: '1.0',
      deviceId: parsed.deviceId || getVaultDeviceId(),
      reviewEvents: Array.isArray(parsed.reviewEvents) ? parsed.reviewEvents : [],
      lyricRemixes: Array.isArray(parsed.lyricRemixes) ? parsed.lyricRemixes : [],
      fieldCaptures: Array.isArray(parsed.fieldCaptures) ? parsed.fieldCaptures : [],
      updatedAt: parsed.updatedAt || new Date().toISOString()
    };
  }

  function writeUserVault(vault) {
    const clean = {
      vaultFormat: 'polyglot-user-vault',
      schemaVersion: '1.0',
      deviceId: vault.deviceId || getVaultDeviceId(),
      reviewEvents: Array.isArray(vault.reviewEvents) ? vault.reviewEvents.slice(-2000) : [],
      lyricRemixes: Array.isArray(vault.lyricRemixes) ? vault.lyricRemixes.slice(0, 60) : [],
      fieldCaptures: Array.isArray(vault.fieldCaptures) ? vault.fieldCaptures.slice(0, 120) : [],
      updatedAt: new Date().toISOString()
    };
    if (!writeJsonStorage(VAULT_STORAGE_KEY, clean) && clean.reviewEvents.length > 450) {
      clean.reviewEvents = clean.reviewEvents.slice(-450);
      writeJsonStorage(VAULT_STORAGE_KEY, clean);
    }
    return clean;
  }

  function appendReviewEventToVault(evt) {
    const vault = readUserVault();
    const entry = {
      eventId: evt?.eventId || `evt_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      ts: evt?.ts || new Date().toISOString(),
      deviceId: evt?.deviceId || getVaultDeviceId(),
      edgeId: evt?.edgeId || null,
      cardUid: evt?.cardUid || null,
      score: Number(evt?.score || 3),
      rawScore: Number(evt?.rawScore ?? evt?.score ?? 3),
      stability: Number(evt?.stability || 4.0),
      retrievability: Number(evt?.retrievability ?? 95),
      drills: Number(evt?.drills || 1),
      latencyMs: evt?.latencyMs ?? null,
      hintUsed: Boolean(evt?.hintUsed),
      verifiedBy: evt?.verifiedBy || 'self',
      channel: evt?.channel || null,
      channels: evt?.channels && typeof evt.channels === 'object' ? evt.channels : null,
      proofTier: evt?.proofTier || null,
      noiseVerified: Boolean(evt?.noiseVerified),
      f0DeltaSt: evt?.f0DeltaSt ?? null
    };
    vault.reviewEvents.push(entry);
    writeUserVault(vault);
    try {
      global.dispatchEvent(new CustomEvent('polyglot:vault-updated', { detail: { type: 'review_event', entry } }));
    } catch (_) { }
    return entry;
  }

  function readAllFieldCaptures() {
    const direct = readJsonStorage(FIELD_CAPTURES_STORAGE_KEY, []);
    const vault = readUserVault();
    const byId = new Map();
    [...(Array.isArray(direct) ? direct : []), ...(vault.fieldCaptures || [])].forEach(item => {
      if (item && item.id && !byId.has(item.id)) byId.set(item.id, item);
    });
    return Array.from(byId.values())
      .sort((a, b) => (Date.parse(b.createdAt || '') || 0) - (Date.parse(a.createdAt || '') || 0))
      .slice(0, 120);
  }

  function readAllLyricRemixes() {
    const direct = readJsonStorage(LYRIC_REMIX_STORAGE_KEY, []);
    const vault = readUserVault();
    const byId = new Map();
    [...(Array.isArray(direct) ? direct : []), ...(vault.lyricRemixes || [])].forEach(item => {
      if (item && item.id && !byId.has(item.id)) byId.set(item.id, item);
    });
    return Array.from(byId.values())
      .sort((a, b) => (Date.parse(b.createdAt || '') || 0) - (Date.parse(a.createdAt || '') || 0))
      .slice(0, 60);
  }

  function unionById(targetArr, incomingArr, limit = 60) {
    const seen = new Set();
    const merged = [];
    let added = 0;
    (Array.isArray(targetArr) ? targetArr : []).forEach(item => {
      if (item && item.id && !seen.has(item.id)) {
        seen.add(item.id);
        merged.push(item);
      }
    });
    (Array.isArray(incomingArr) ? incomingArr : []).forEach(item => {
      if (item && item.id && !seen.has(item.id)) {
        seen.add(item.id);
        merged.push(item);
        added += 1;
      }
    });
    merged.sort((a, b) => (Date.parse(b.createdAt || '') || 0) - (Date.parse(a.createdAt || '') || 0));
    return { merged: merged.slice(0, limit), added };
  }

  function readAllAudioCuesMap() {
    const raw = readJsonStorage(AUDIO_CUES_STORAGE_KEY, {});
    return raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  }

  const userVaultHelper = {
    STORAGE_KEY: VAULT_STORAGE_KEY,
    PROMOTED_PHRASE_KEY,
    AUDIO_CUES_STORAGE_KEY,
    getDeviceId: getVaultDeviceId,
    readVault: readUserVault,
    writeVault: writeUserVault,
    appendReviewEvent: appendReviewEventToVault,
    getAllAudioCues: readAllAudioCuesMap,
    getAudioCue(stanzaId) {
      if (!stanzaId) return null;
      const map = readAllAudioCuesMap();
      return map[stanzaId] || null;
    },
    saveAudioCue(stanzaId, cueSpec = {}) {
      const id = String(stanzaId || '').trim();
      if (!id) return null;
      const startNum = Number(cueSpec.startSec);
      const startSec = Number.isFinite(startNum) && startNum >= 0 ? Number(startNum.toFixed(2)) : 0;
      const rawEnd = cueSpec.endSec === '' || cueSpec.endSec === null || cueSpec.endSec === undefined
        ? null
        : Number(cueSpec.endSec);
      let endSec = rawEnd !== null && Number.isFinite(rawEnd) && rawEnd >= 0 ? Number(rawEnd.toFixed(2)) : null;
      if (endSec !== null && endSec < startSec) endSec = startSec;
      const entry = {
        stanzaId: id,
        startSec,
        endSec,
        label: String(cueSpec.label || '').trim(),
        updatedAt: new Date().toISOString()
      };
      const map = readAllAudioCuesMap();
      map[id] = entry;
      writeJsonStorage(AUDIO_CUES_STORAGE_KEY, map);
      try {
        global.dispatchEvent(new CustomEvent('polyglot:vault-updated', { detail: { type: 'audio_cue', entry } }));
      } catch (_) { }
      return entry;
    },
    clearAudioCue(stanzaId) {
      const id = String(stanzaId || '').trim();
      if (!id) return;
      const map = readAllAudioCuesMap();
      if (Object.prototype.hasOwnProperty.call(map, id)) {
        delete map[id];
        writeJsonStorage(AUDIO_CUES_STORAGE_KEY, map);
        try {
          global.dispatchEvent(new CustomEvent('polyglot:vault-updated', { detail: { type: 'audio_cue_clear', stanzaId: id } }));
        } catch (_) { }
      }
    },
    saveLyricRemix(entry) {
      if (!entry || typeof entry !== 'object') return null;
      const normalized = {
        id: entry.id || `rem_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        createdAt: entry.createdAt || new Date().toISOString(),
        ...entry
      };
      const existingDirect = readJsonStorage(LYRIC_REMIX_STORAGE_KEY, []);
      const safeDirect = Array.isArray(existingDirect) ? existingDirect : [];
      const nextDirect = [normalized, ...safeDirect.filter(x => x && x.id !== normalized.id)].slice(0, 60);
      writeJsonStorage(LYRIC_REMIX_STORAGE_KEY, nextDirect);

      const vault = readUserVault();
      vault.lyricRemixes = [normalized, ...(vault.lyricRemixes || []).filter(x => x && x.id !== normalized.id)].slice(0, 60);
      writeUserVault(vault);
      try {
        global.dispatchEvent(new CustomEvent('polyglot:vault-updated', { detail: { type: 'lyric_remix', entry: normalized } }));
      } catch (_) { }
      return normalized;
    },
    getSummary() {
      const vault = readUserVault();
      const fsrsStore = readUnifiedFsrsStore();
      const remixes = readAllLyricRemixes();
      const spinoffsMap = readJsonStorage(CUSTOM_SPINOFFS_STORAGE_KEY, {}) || {};
      const customSpinOffsCount = Object.values(spinoffsMap).reduce(
        (acc, list) => acc + (Array.isArray(list) ? list.length : 0),
        0
      );
      const atelier = readJsonStorage(ATELIER_STATE_STORAGE_KEY, null);
      const lotusDrilledCount = atelier && atelier.lotusDrilled && typeof atelier.lotusDrilled === 'object'
        ? Object.keys(atelier.lotusDrilled).filter(k => atelier.lotusDrilled[k]).length
        : 0;
      const audioCuesCount = Object.keys(readAllAudioCuesMap()).length;
      const fieldCaptures = readAllFieldCaptures();
      return {
        deviceId: getVaultDeviceId(),
        reviewEventsCount: vault.reviewEvents.length,
        fsrsEdgesCount: Object.keys(fsrsStore.byEdgeId || {}).length,
        lyricRemixesCount: remixes.length,
        customSpinOffsCount,
        lotusDrilledCount,
        audioCuesCount,
        fieldCapturesCount: fieldCaptures.length,
        updatedAt: vault.updatedAt
      };
    },
    getFieldCaptures() {
      return readAllFieldCaptures();
    },
    getStorageHealth() {
      let approxBytes = 0;
      try {
        [
          UNIFIED_FSRS_STORAGE_KEY,
          VAULT_STORAGE_KEY,
          FIELD_CAPTURES_STORAGE_KEY,
          LYRIC_REMIX_STORAGE_KEY,
          AUDIO_CUES_STORAGE_KEY,
          CUSTOM_SPINOFFS_STORAGE_KEY,
          ATELIER_STATE_STORAGE_KEY
        ].forEach((k) => {
          const val = global.localStorage?.getItem?.(k);
          if (val) approxBytes += val.length * 2;
        });
      } catch (_) {}
      return { approxBytes, quotaWarning: lastStorageWarning };
    },
    saveFieldCapture({
      kind = 'froze',
      registerId = 'CZ_OVA',
      arenaId = 'terrace',
      cardUid = null,
      edgeId = null,
      text = '',
      note = ''
    } = {}) {
      const cleanKind = ['landed', 'flopped', 'froze', 'heard'].includes(String(kind)) ? String(kind) : 'froze';
      const normCulture = normalizeCulture(registerId || 'CZ_OVA');
      const cleanReg = normCulture?.registerId || 'CZ_OVA';
      const cleanArena = normalizeArenaId(arenaId || 'terrace');
      const entry = {
        id: `fc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        kind: cleanKind,
        registerId: cleanReg,
        arenaId: cleanArena,
        cardUid: cardUid || null,
        edgeId: edgeId || null,
        text: String(text || '').trim(),
        note: String(note || '').trim(),
        deviceId: getVaultDeviceId(),
        createdAt: new Date().toISOString()
      };
      const cur = readAllFieldCaptures();
      const next = [entry, ...cur.filter(x => x && x.id !== entry.id)].slice(0, 120);
      writeJsonStorage(FIELD_CAPTURES_STORAGE_KEY, next);
      const vault = readUserVault();
      vault.fieldCaptures = next;
      writeUserVault(vault);

      if (cleanKind === 'landed' || cleanKind === 'flopped') {
        const targetEdge = edgeId || `FIELD_${cleanReg}_${cleanArena.toUpperCase()}`;
        fsrsHelper.recordGrade({
          edgeId: targetEdge,
          cardUid: cardUid || null,
          score: cleanKind === 'landed' ? 5 : 1,
          stability: cleanKind === 'landed' ? 10.0 : 1.5,
          retrievability: cleanKind === 'landed' ? 99 : 55,
          verifiedBy: 'field',
          channel: 'field'
        });
      }

      try {
        global.dispatchEvent(new CustomEvent('polyglot:vault-updated', { detail: { type: 'field_capture', entry } }));
      } catch (_) { }
      return entry;
    },
    deleteFieldCapture(id) {
      const targetId = String(id || '').trim();
      if (!targetId) return false;
      const next = readAllFieldCaptures().filter(x => x && x.id !== targetId);
      writeJsonStorage(FIELD_CAPTURES_STORAGE_KEY, next);
      const vault = readUserVault();
      vault.fieldCaptures = next;
      writeUserVault(vault);
      try {
        global.dispatchEvent(new CustomEvent('polyglot:vault-updated', { detail: { type: 'field_capture_delete', id: targetId } }));
      } catch (_) { }
      return true;
    },
    exportVault() {
      const vault = readUserVault();
      return {
        vaultFormat: 'polyglot-user-vault',
        schemaVersion: '1.0',
        exportedAt: new Date().toISOString(),
        deviceId: getVaultDeviceId(),
        reviewEvents: vault.reviewEvents,
        fsrsStore: readUnifiedFsrsStore(),
        lyricRemixes: readAllLyricRemixes(),
        customSpinOffs: readJsonStorage(CUSTOM_SPINOFFS_STORAGE_KEY, {}) || {},
        stanzaAudioCues: readAllAudioCuesMap(),
        fieldCaptures: readAllFieldCaptures(),
        atelierState: readJsonStorage(ATELIER_STATE_STORAGE_KEY, null),
        activeContext: getSavedContext()
      };
    },
    importVault(rawJsonOrObj) {
      let incoming = rawJsonOrObj;
      if (typeof rawJsonOrObj === 'string') {
        incoming = JSON.parse(rawJsonOrObj);
      }
      if (!incoming || typeof incoming !== 'object' || incoming.vaultFormat !== 'polyglot-user-vault') {
        throw new Error('Invalid vault file: expected vaultFormat="polyglot-user-vault".');
      }

      // 1. Conflict-free union of append-only reviewEvents
      const curVault = readUserVault();
      const evtById = new Map();
      curVault.reviewEvents.forEach(e => {
        if (e && e.eventId) evtById.set(e.eventId, e);
      });
      let addedEvents = 0;
      (Array.isArray(incoming.reviewEvents) ? incoming.reviewEvents : []).forEach(e => {
        if (e && e.eventId && !evtById.has(e.eventId)) {
          evtById.set(e.eventId, e);
          addedEvents += 1;
        }
      });
      const allEvents = Array.from(evtById.values()).sort(
        (a, b) => (Date.parse(a.ts || '') || 0) - (Date.parse(b.ts || '') || 0)
      );

      // 2. Reconcile FSRS store from incoming snapshot + replayed newest events (preserving channels & proof telemetry)
      let mergedFsrs = mergeFsrsStore(incoming.fsrsStore || {});
      allEvents.forEach(ev => {
        const rec = {
          edgeId: ev.edgeId || null,
          cardUid: ev.cardUid || null,
          lastGrade: Number(ev.score || 3),
          rawGrade: ev.rawScore !== undefined ? Number(ev.rawScore) : Number(ev.score || 3),
          stability: Number(ev.stability || 4.0),
          retrievability: Number(ev.retrievability ?? 95),
          drills: Number(ev.drills || 1),
          daysAgo: 0,
          latencyMs: ev.latencyMs ?? null,
          hintUsed: Boolean(ev.hintUsed),
          verifiedBy: ev.verifiedBy || 'self',
          noiseVerified: Boolean(ev.noiseVerified),
          f0DeltaSt: ev.f0DeltaSt ?? null,
          channels: ev.channels && typeof ev.channels === 'object' ? ev.channels : undefined,
          proofTier: ev.proofTier || undefined,
          updatedAt: ev.ts || new Date().toISOString()
        };
        if (rec.edgeId) {
          mergedFsrs.byEdgeId[rec.edgeId] = mergeFsrsRecord(mergedFsrs.byEdgeId[rec.edgeId], rec, false);
        }
        if (rec.cardUid) {
          mergedFsrs.byCardUid[rec.cardUid] = mergeFsrsRecord(mergedFsrs.byCardUid[rec.cardUid], rec, false);
        }
      });
      mergedFsrs.updatedAt = Date.now();
      writeUnifiedFsrsStore(mergedFsrs);

      // 3. Union lyricRemixes & customSpinOffs
      const curRemixes = readAllLyricRemixes();
      const remixUnion = unionById(curRemixes, incoming.lyricRemixes, 60);
      writeJsonStorage(LYRIC_REMIX_STORAGE_KEY, remixUnion.merged);

      const curSpinOffs = readJsonStorage(CUSTOM_SPINOFFS_STORAGE_KEY, {}) || {};
      const incSpinOffs = (incoming.customSpinOffs && typeof incoming.customSpinOffs === 'object') ? incoming.customSpinOffs : {};
      let addedSpinOffs = 0;
      Object.entries(incSpinOffs).forEach(([k, list]) => {
        const u = unionById(curSpinOffs[k] || [], list, 16);
        curSpinOffs[k] = u.merged;
        addedSpinOffs += u.added;
      });
      writeJsonStorage(CUSTOM_SPINOFFS_STORAGE_KEY, curSpinOffs);

      // 3b. Merge stanzaAudioCues (newest updatedAt wins per stanzaId)
      if (incoming.stanzaAudioCues && typeof incoming.stanzaAudioCues === 'object') {
        const curCues = readAllAudioCuesMap();
        Object.entries(incoming.stanzaAudioCues).forEach(([stzId, cue]) => {
          if (!cue || typeof cue !== 'object') return;
          const prevTs = Date.parse(curCues[stzId]?.updatedAt || '') || 0;
          const incTs = Date.parse(cue.updatedAt || '') || 0;
          if (!curCues[stzId] || incTs >= prevTs) {
            curCues[stzId] = { ...cue, stanzaId: stzId };
          }
        });
        writeJsonStorage(AUDIO_CUES_STORAGE_KEY, curCues);
      }

      // 4. Non-destructively merge Atelier local progress
      if (incoming.atelierState && typeof incoming.atelierState === 'object') {
        const curAt = readJsonStorage(ATELIER_STATE_STORAGE_KEY, null) || {};
        const nextAt = {
          ...curAt,
          lotusDrilled: { ...(curAt.lotusDrilled || {}), ...(incoming.atelierState.lotusDrilled || {}) },
          wetworkChecks: { ...(curAt.wetworkChecks || {}), ...(incoming.atelierState.wetworkChecks || {}) },
          wbsChecks: { ...(curAt.wbsChecks || {}), ...(incoming.atelierState.wbsChecks || {}) }
        };
        if (Array.isArray(curAt.cards) || Array.isArray(incoming.atelierState.cards)) {
          const byUid = new Map();
          [...(curAt.cards || []), ...(incoming.atelierState.cards || [])].forEach(c => {
            if (c && c.uid) byUid.set(c.uid, { ...(byUid.get(c.uid) || {}), ...c });
          });
          nextAt.cards = Array.from(byUid.values());
        }
        writeJsonStorage(ATELIER_STATE_STORAGE_KEY, nextAt);
      }

      // 3c. Union fieldCaptures
      const curCaptures = readAllFieldCaptures();
      const captureUnion = unionById(curCaptures, incoming.fieldCaptures, 120);
      writeJsonStorage(FIELD_CAPTURES_STORAGE_KEY, captureUnion.merged);

      curVault.reviewEvents = allEvents.slice(-2000);
      curVault.lyricRemixes = remixUnion.merged;
      curVault.fieldCaptures = captureUnion.merged;
      writeUserVault(curVault);
      broadcastFsrsSync(mergedFsrs);
      try {
        global.dispatchEvent(new CustomEvent('polyglot:vault-updated', { detail: { type: 'import', addedEvents, addedRemixes: remixUnion.added, addedFieldCaptures: captureUnion.added } }));
      } catch (_) { }

      return {
        ok: true,
        addedEvents,
        addedRemixes: remixUnion.added,
        addedSpinOffs,
        addedFieldCaptures: captureUnion.added,
        mergedFsrsEdges: Object.keys(mergedFsrs.byEdgeId || {}).length
      };
    },
    promotePhraseToAtelier(payload) {
      if (!payload || typeof payload !== 'object') return null;
      const normalizedCulture = normalizeCulture(payload.registerId || 'CZ_OVA');
      const item = {
        phrase: String(payload.phrase || '').trim(),
        spokenStd: String(payload.spokenStd || '').trim(),
        spokenLocal: String(payload.spokenLocal || '').trim(),
        registerId: (normalizedCulture && normalizedCulture.registerId) || 'CZ_OVA',
        arenaId: normalizeArenaId(payload.arenaId || 'terrace'),
        sourceSongTitle: String(payload.sourceSongTitle || '').trim(),
        stanzaId: payload.stanzaId || null,
        ts: Date.now()
      };
      writeJsonStorage(PROMOTED_PHRASE_KEY, item);
      broadcastContext({
        registerId: item.registerId,
        arenaId: item.arenaId,
        sourceApp: 'anthems-promote'
      });
      return item;
    },
    peekPromotedPhrase() {
      return readJsonStorage(PROMOTED_PHRASE_KEY, null);
    },
    consumePromotedPhrase() {
      const item = readJsonStorage(PROMOTED_PHRASE_KEY, null);
      try {
        if (global.localStorage) global.localStorage.removeItem(PROMOTED_PHRASE_KEY);
      } catch (_) { }
      return item;
    }
  };

  // =========================================================================
  // INDEXEDDB PERSISTENT AUDIO BLOB STORE (Survives tab hops & refreshes)
  // =========================================================================
  const AUDIO_DB_NAME = 'polyglot_audio_blobs_v1';
  const AUDIO_STORE_NAME = 'songs';
  const memoryAudioFallback = new Map();

  function openAudioDb() {
    return new Promise((resolve, reject) => {
      if (!global.indexedDB) {
        reject(new Error('IndexedDB unavailable'));
        return;
      }
      const req = global.indexedDB.open(AUDIO_DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(AUDIO_STORE_NAME)) {
          db.createObjectStore(AUDIO_STORE_NAME, { keyPath: 'songUid' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error('IndexedDB open failed'));
    });
  }

  const audioStoreHelper = {
    async putAudio(songUid, blob, fileName = 'track.mp3') {
      const uid = String(songUid || '').trim();
      if (!uid || !blob) return null;
      const record = {
        songUid: uid,
        blob,
        fileName: String(fileName || 'track.mp3'),
        updatedAt: new Date().toISOString()
      };
      memoryAudioFallback.set(uid, record);
      try {
        const db = await openAudioDb();
        await new Promise((resolve, reject) => {
          const tx = db.transaction(AUDIO_STORE_NAME, 'readwrite');
          tx.objectStore(AUDIO_STORE_NAME).put(record);
          tx.oncomplete = () => { db.close(); resolve(); };
          tx.onerror = () => { db.close(); reject(tx.error); };
        });
      } catch (_) {}
      return record;
    },
    async getAudio(songUid) {
      const uid = String(songUid || '').trim();
      if (!uid) return null;
      try {
        const db = await openAudioDb();
        const res = await new Promise((resolve, reject) => {
          const tx = db.transaction(AUDIO_STORE_NAME, 'readonly');
          const req = tx.objectStore(AUDIO_STORE_NAME).get(uid);
          req.onsuccess = () => { db.close(); resolve(req.result || null); };
          req.onerror = () => { db.close(); reject(req.error); };
        });
        if (res && res.blob) return res;
      } catch (_) {}
      return memoryAudioFallback.get(uid) || null;
    },
    async deleteAudio(songUid) {
      const uid = String(songUid || '').trim();
      if (!uid) return false;
      memoryAudioFallback.delete(uid);
      try {
        const db = await openAudioDb();
        await new Promise((resolve, reject) => {
          const tx = db.transaction(AUDIO_STORE_NAME, 'readwrite');
          tx.objectStore(AUDIO_STORE_NAME).delete(uid);
          tx.oncomplete = () => { db.close(); resolve(); };
          tx.onerror = () => { db.close(); reject(tx.error); };
        });
      } catch (_) {}
      return true;
    }
  };

  global.PolyglotAPI = api;
  global.PolyglotFSRS = fsrsHelper;
  global.PolyglotUserVault = userVaultHelper;
  global.PolyglotAudioStore = audioStoreHelper;
  global.PolyglotMobile = mobileHelper;
  global.PolyglotSyncBus = {
    CULTURE_META,
    LAST_APP_STORAGE_KEY,
    LEGACY_APP_ROUTES,
    isEmbedded: isEmbeddedFrame,
    normalizeCulture,
    normalizeArenaId,
    resolveLegacyAppRoute,
    getContext: getSavedContext,
    setContext: broadcastContext,
    applyContext: applyContextToCurrentPage,
    navigateApp
  };
})(window);
