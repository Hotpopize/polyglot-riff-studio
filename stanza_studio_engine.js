(function (global) {
  'use strict';

  const REMIX_STORAGE_KEY = 'polyglot_stanza_remixes_v1';
  const REG_ORDER = ['CZ_OVA', 'AT_VIE', 'RU_ALA', 'EN_YYC', 'ES_SOT'];
  const REG_CODES = {
    CZ_OVA: { code: 'CZ', label: 'Czech (Ostrava)' },
    AT_VIE: { code: 'AT', label: 'German (Vienna)' },
    RU_ALA: { code: 'RU', label: 'Russian (Almaty)' },
    EN_YYC: { code: 'EN', label: 'English (Calgary)' },
    ES_SOT: { code: 'ES', label: 'Spanish (Sotogrande)' }
  };

  const LENS_CATALOG = {
    DEADPAN: {
      id: 'DEADPAN',
      label: 'Deadpan',
      cue: 'Unbothered eyebrow raise, flat pitch drop (-4 ST), zero hype.'
    },
    SABOTEUR: {
      id: 'SABOTEUR',
      label: 'Saboteur',
      cue: 'Playful needle right at the elephant in the room, clipped ending.'
    },
    RACONTEUR: {
      id: 'RACONTEUR',
      label: 'Raconteur',
      cue: 'Warm chest-voice storytelling cadence, 0.5s beat before the turn.'
    },
    FERGUSON: {
      id: 'FERGUSON',
      label: 'Ferguson',
      cue: 'Sharp punchy downbeat on key noun, hair-trigger comic timing.'
    },
    ONEAL: {
      id: 'ONEAL',
      label: 'O’Neal',
      cue: 'Zero apology truth bomb, lean back and let the silence work.'
    },
    WILLIAMS: {
      id: 'WILLIAMS',
      label: 'Williams',
      cue: 'Theatrical cadence contrast, playful shift from polish to street.'
    }
  };

  const ARENA_SLOT_FRAMES = {
    terrace: {
      std: {
        CZ_OVA: 'Když si tak v klidu sedneme večer na terasu—',
        AT_VIE: 'Wenn man abends in Ruhe auf der Terrasse sitzt—',
        RU_ALA: 'Когда вечером спокойно сидим на террасе—',
        EN_YYC: 'Sitting out on the terrace after hours—',
        ES_SOT: 'Sentados tranquilos en la terraza por la noche—'
      },
      local: {
        CZ_OVA: 'Hele, tady na terase si můžeme odložit kravaty—',
        AT_VIE: 'Schau, da heraußen auf der Terrasse braucht es kein Theater—',
        RU_ALA: 'Слушай, родной, здесь на террасе без лишних понтов—',
        EN_YYC: 'Out here on the terrace, bud, lose the tie—',
        ES_SOT: 'Oye, tío, aquí en la terraza sobra el postureo—'
      },
      hook: {
        CZ_OVA: 'Do čeho vlastně dáváš energii, když zhasnou reflektory?',
        AT_VIE: 'Was treibt dich eigentlich an, wenn die Show vorbei ist?',
        RU_ALA: 'Что тебя по-настоящему цепляет, когда гаснет свет?',
        EN_YYC: 'What actually keeps your engine running when the noise stops?',
        ES_SOT: '¿Qué te mueve de verdad cuando se apagan los focos?'
      }
    },
    b2b: {
      std: {
        CZ_OVA: 'Podívejme se na projekt věcně z pohledu architektury:',
        AT_VIE: 'Betrachten wir das System sachlich auf Architekturebene:',
        RU_ALA: 'Давайте посмотрим на систему предметно с инженерной стороны:',
        EN_YYC: 'Looking at the architecture objectively without slide decks:',
        ES_SOT: 'Viendo el sistema con rigor desde la ingeniería:'
      },
      local: {
        CZ_OVA: 'Na první dobrou bez navoněné bídy v prezentaci:',
        AT_VIE: 'Geh bitte, lassen wir das Hochglanz-PDF weg:',
        RU_ALA: 'Короче, без лишней презентационной воды:',
        EN_YYC: 'Real talk, cut the slide-deck polish for a second:',
        ES_SOT: 'Al grano, tío, sin presentaciones de escaparate:'
      },
      hook: {
        CZ_OVA: 'Který úzký profil teď brzdí celý váš tým?',
        AT_VIE: 'Wo klemmt der Motor im Alltag gerade am meisten?',
        RU_ALA: 'Какое узкое место сейчас больше всего тормозит команду?',
        EN_YYC: 'Which bottleneck is costing your team the most momentum right now?',
        ES_SOT: '¿Cuál es el cuello de botella que os frena ahora mismo?'
      }
    },
    wien: {
      std: {
        CZ_OVA: 'V klidu rohového stolu ve Vídni je prostor na upřímnost:',
        AT_VIE: 'Am Eckplatz im Kaffeehaus bleibt Raum für Klartext:',
        RU_ALA: 'За угловым столиком в Вене можно говорить прямо:',
        EN_YYC: 'At the corner table in Vienna there is room for candor:',
        ES_SOT: 'En la mesa de esquina de Viena cabe hablar claro:'
      },
      local: {
        CZ_OVA: 'Tady u rohového stolu mluvíme bez diplomatických rukaviček:',
        AT_VIE: 'Da am Ecktisch im Café reden wir Tacheles, Oida:',
        RU_ALA: 'За угловым столиком в Вене говорим начистоту, без масок:',
        EN_YYC: 'Corner table rules: drop the guard at the coat check:',
        ES_SOT: 'Aquí en la esquina hablamos claro, sin guantes:'
      },
      hook: {
        CZ_OVA: 'Co by se změnilo, kdybychom to vzali bez vytáček?',
        AT_VIE: 'Was wäre der nächste Zug, wenn wir die Vorsicht kurz ablegen?',
        RU_ALA: 'Какой шаг ты бы сделал первым, если убрать лишнюю осторожность?',
        EN_YYC: 'What move makes sense once we leave hesitation at the door?',
        ES_SOT: '¿Qué paso darías si dejamos las reservas en el ropero?'
      }
    },
    polo: {
      std: {
        CZ_OVA: 'V posledním chukkeru rozhoduje klidná ruka a přesný cit:',
        AT_VIE: 'Im letzten Chukker zählt ruhige Führung statt Hektik:',
        RU_ALA: 'В решающем чаккере решает точное чувство ритма:',
        EN_YYC: 'In the final chukker it comes down to calm touch under speed:',
        ES_SOT: 'En el último chukker manda el temple y la buena muñeca:'
      },
      local: {
        CZ_OVA: 'Tady v paddocku poznáš hned, kdo má cit pro tah na bránu:',
        AT_VIE: 'Am Rand vom Paddock siehst sofort, wer echtes Gspür hat:',
        RU_ALA: 'В паддоке сразу видно, кто держит темп по красоте:',
        EN_YYC: 'Out in the paddock you see right away who has steady hands:',
        ES_SOT: 'Aquí en el paddock se nota al instante quién tiene buena muñeca:'
      },
      hook: {
        CZ_OVA: 'Jak držíte čistý rytmus, když tempo vyletí nahoru?',
        AT_VIE: 'Wie hältst du den Takt sauber, wenn das Tempo anzieht?',
        RU_ALA: 'Как вы держите чистый ритм, когда темп резко растёт?',
        EN_YYC: 'How do you keep touch clean when the pace spikes?',
        ES_SOT: '¿Cómo mantienes el pulso firme cuando sube el ritmo?'
      }
    },
    runway: {
      std: {
        CZ_OVA: 'Za kulisami přehlídky rozhoduje poctivý střih, ne pozlátko:',
        AT_VIE: 'Hinter der Bühne zählt die echte Naht, nicht das Blitzlicht:',
        RU_ALA: 'За кулисами показа решает крой, а не вспышки камер:',
        EN_YYC: 'Backstage at the runway it is the seam work that holds up:',
        ES_SOT: 'Entre bambalinas manda el buen corte, no el foco:'
      },
      local: {
        CZ_OVA: 'V zákulisí švy nelžou, i když navenek září světla:',
        AT_VIE: 'Hinterm Vorhang siehst sofort, ob der Schnitt wirklich sitzt:',
        RU_ALA: 'В закулисье сразу видно качество кроя без глянцевой пыли:',
        EN_YYC: 'Backstage tells the truth fast—no filter covers a weak seam:',
        ES_SOT: 'Detrás de la pasarela se ve al momento qué costura aguanta:'
      },
      hook: {
        CZ_OVA: 'Co na tom detailu dělá ten rozdíl, který ostatní přehlédnou?',
        AT_VIE: 'Welches Detail macht da den Unterschied, den die erste Reihe übersieht?',
        RU_ALA: 'Какая деталь здесь делает разницу, которую зал не замечает?',
        EN_YYC: 'Which quiet detail makes the whole piece work?',
        ES_SOT: '¿Qué detalle invisible hace que la pieza funcione?'
      }
    },
    hochkultur: {
      std: {
        CZ_OVA: 'Po skončení premiéry zůstává jen to, co má skutečnou hloubku:',
        AT_VIE: 'Nach dem Applaus bleibt nur das, was echte Substanz hat:',
        RU_ALA: 'После аплодисментов остаётся лишь то, в чём есть глубина:',
        EN_YYC: 'After the applause fades, only real craft holds the room:',
        ES_SOT: 'Cuando cesa el aplauso solo queda lo que tiene fondo:'
      },
      local: {
        CZ_OVA: 'Odložme na chvíli slavnostní smoking a mluvme rovně:',
        AT_VIE: 'Steigen wir aus dem Frack aus und reden ganz normal:',
        RU_ALA: 'Снимем парадный смокинг на минуту и скажем по-честному:',
        EN_YYC: 'Tuxedo aside for ten seconds—here is what actually hits home:',
        ES_SOT: 'Dejando la etiqueta fuera un segundo, lo que queda es esto:'
      },
      hook: {
        CZ_OVA: 'Co vás na tomhle tématu osobně drží už roky?',
        AT_VIE: 'Was fesselt Sie an diesem Thema eigentlich wirklich persönlich?',
        RU_ALA: 'Что в этой теме лично вас цепляет сильнее всего?',
        EN_YYC: 'What part of this still surprises you after all these years?',
        ES_SOT: '¿Qué parte de esto te sigue tocando la fibra hoy?'
      }
    },
    spark: {
      std: {
        CZ_OVA: 'Přeskočme zdvořilostní klišé a pojďme rovnou k věci:',
        AT_VIE: 'Überspringen wir den Standard-Smalltalk und kommen zum Punkt:',
        RU_ALA: 'Пропустим дежурные фразы и перейдём к сути:',
        EN_YYC: 'Let us skip the polite script and start with something real:',
        ES_SOT: 'Saltemos el guion cortés y vayamos a lo vivo:'
      },
      local: {
        CZ_OVA: 'Hele, než začneme klasické kolečko zdvořilostí—',
        AT_VIE: 'Geh bitte, sparen wir uns den üblichen Smalltalk—',
        RU_ALA: 'Слушай, давай сразу без дежурных фраз—',
        EN_YYC: 'Hold on, spare us the autopilot opener—',
        ES_SOT: 'Oye, ahorrémonos la charla de ascensor—'
      },
      hook: {
        CZ_OVA: 'Jaká je nejlepší věc, do které ses dneska pustil?',
        AT_VIE: 'Was ist heute das Gscheiteste, woran du gerade tüftelst?',
        RU_ALA: 'Что самое интересное ты сегодня уже успел замутить?',
        EN_YYC: 'What is the wildest thing you are building this week?',
        ES_SOT: '¿Qué es lo mejor en lo que te has metido hoy?'
      }
    },
    adventure: {
      std: {
        CZ_OVA: 'Někdy je rozumné přestat jen plánovat a vyrazit:',
        AT_VIE: 'Manchmal muss man vom Planen ins Handeln wechseln:',
        RU_ALA: 'Иногда пора перестать взвешивать и сделать шаг:',
        EN_YYC: 'At some point analysis gives way to movement:',
        ES_SOT: 'A veces conviene dejar de medir y ponerse en marcha:'
      },
      local: {
        CZ_OVA: 'Nenechme to jen zaparkované v garáži — pusťme to s plnou parou:',
        AT_VIE: 'Genug überlegt — schauen wir, was wir heut noch anreißen:',
        RU_ALA: 'Хватит держать коня в стойле — погнали без тормозов:',
        EN_YYC: 'Stop overthinking it in the garage—let us actually give ’er:',
        ES_SOT: 'Nunca miremos los toros desde la barrera — mójate un poco:'
      },
      hook: {
        CZ_OVA: 'Kam to rozjedeme jako první krok hned teď?',
        AT_VIE: 'Wohin reißen wir die erste Etappe jetzt gleich an?',
        RU_ALA: 'Куда рванём первым шагом прямо сейчас?',
        EN_YYC: 'Where do we point this first tonight?',
        ES_SOT: '¿Cuál es la jugada que te pide el cuerpo ahora mismo?'
      }
    }
  };

  const state = {
    activeMode: 'map',
    zeroEnglish: false,
    lastSongUid: null,
    selectedStanzaId: null,
    pendingStanzaId: null,
    selectedChunkId: null,
    switchDirection: 'src_to_tgt',
    switchTargetReg: null,
    switchSourceMode: 'twin',
    switchRevealed: false,
    earFirstMode: false,
    earMatrixPeeked: false,
    audioDockOpen: false,
    audioObjectUrls: {},
    audioHydratedKeys: {},
    activeAudioStopAt: null,
    audioFeedbackNote: '',
    remixRegisterMode: 'local',
    remixVerbosity: 'riff',
    remixLensId: 'DEADPAN',
    remixDraftText: '',
    remixDraftKey: '',
    lastGradeNote: '',
    lastSaveNote: '',
    lastCtx: null,
    lastMountEl: null
  };

  function escHtml(v) {
    return String(v || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function regCodeBadge(regId, extraClass) {
    const meta = REG_CODES[regId] || { code: String(regId || '??').slice(0, 2).toUpperCase(), label: regId };
    return `<span class="m3-badge-code ${extraClass || ''}">${escHtml(meta.code)}</span>`;
  }

  function formatFrameTitle(frame) {
    return String(frame || 'STANZA')
      .toLowerCase()
      .split('_')
      .map(w => (w ? w[0].toUpperCase() + w.slice(1) : ''))
      .join(' ');
  }

  function buildFallbackUnits(song) {
    const rawStanzas = Array.isArray(song?.lyric_stanzas) && song.lyric_stanzas.length
      ? song.lyric_stanzas
      : [song?.lyric || ''];
    return rawStanzas.slice(0, 4).map((st, idx) => {
      const linesText = String(st || '').split('\n').map(l => l.trim()).filter(Boolean);
      return {
        stanza_id: `STZ_FALLBACK_${song?.uid || 'SONG'}_${idx + 1}`,
        stanza_index: idx,
        role: idx === 0 ? 'CHORUS' : 'VERSE',
        pragmatic_frame: 'STANZA_STUDY',
        frame_label: `Stanza ${idx + 1}`,
        lines: linesText.map((ln, lIdx) => ({
          line_no: lIdx + 1,
          text: ln,
          stress_cue: 'Follow song bar pulse.',
          literal_en: '',
          working_meaning: idx === 0 ? (song?.cultural_vibe || '') : '',
          grammar_tag: null,
          false_friend_shield: null,
          mlf_gate: lIdx === 0 ? (song?.pivotText ? 'ale / pivot' : null) : null
        })),
        extracted_chunks: [
          {
            chunk_id: `CHK_FB_${song?.uid || 'SONG'}_${idx + 1}`,
            label: `${song?.title || 'Anthem'} Stanza ${idx + 1}`,
            spoken_std: song?.pivotText || linesText[0] || '',
            spoken_local: linesText.join(' / '),
            register_delta: 'Stanza phrase → spoken drill',
            mlf_switch: {
              gate_token: '—',
              gate_rule: 'Pause 0.5s at clause boundary before switching register.',
              after_clause: linesText[0] || ''
            },
            spoken_parallels: {}
          }
        ]
      };
    });
  }

  function resolveViewModel(ctx) {
    const song = ctx?.song || {};
    if (song.uid && state.lastSongUid !== song.uid) {
      state.lastSongUid = song.uid;
      state.lastGradeNote = '';
      state.lastSaveNote = '';
      state.audioFeedbackNote = '';
      state.activeAudioStopAt = null;
      state.switchRevealed = false;
      state.earMatrixPeeked = false;
      state.remixDraftKey = '';
    }
    const nativeReg = ctx?.nativeReg || (song.id === 'WEEKND' ? 'EN_YYC' : (song.register_id || 'CZ_OVA'));
    const hasRichUnits = Array.isArray(song.stanza_units) && song.stanza_units.length > 0;
    const units = hasRichUnits ? song.stanza_units : buildFallbackUnits(song);
    const twins = Array.isArray(song.stanza_twins) ? song.stanza_twins : [];

    let selectedUnit = units.find(u => u.stanza_id === state.selectedStanzaId);
    if (hasRichUnits && state.pendingStanzaId) {
      const pendingMatch = units.find(u => u.stanza_id === state.pendingStanzaId);
      if (pendingMatch) {
        selectedUnit = pendingMatch;
        state.selectedStanzaId = pendingMatch.stanza_id;
        state.pendingStanzaId = null;
      }
    }
    if (!selectedUnit) selectedUnit = units[0];
    if (selectedUnit && state.selectedStanzaId !== selectedUnit.stanza_id) {
      state.selectedStanzaId = selectedUnit.stanza_id;
    }

    const chunks = Array.isArray(selectedUnit?.extracted_chunks) ? selectedUnit.extracted_chunks : [];
    let selectedChunk = chunks.find(c => c.chunk_id === state.selectedChunkId) || chunks[0] || null;
    if (selectedChunk && state.selectedChunkId !== selectedChunk.chunk_id) {
      state.selectedChunkId = selectedChunk.chunk_id;
    }

    const stanzaTwins = twins.filter(t => t.source_stanza_id === selectedUnit?.stanza_id);
    const displayTwins = stanzaTwins.length ? stanzaTwins : twins;

    const targetRegOptions = REG_ORDER.filter(r => r !== nativeReg);
    if (!state.switchTargetReg || !targetRegOptions.includes(state.switchTargetReg)) {
      state.switchTargetReg =
        (ctx?.activeSwitchTargetReg && targetRegOptions.includes(ctx.activeSwitchTargetReg) && ctx.activeSwitchTargetReg) ||
        stanzaTwins[0]?.target_register_id ||
        targetRegOptions[0];
    }

    const matchingTwinForTarget =
      stanzaTwins.find(t => t.target_register_id === state.switchTargetReg) ||
      twins.find(t => t.target_register_id === state.switchTargetReg) ||
      stanzaTwins[0] ||
      twins[0] ||
      null;

    if (state.switchSourceMode === 'twin' && !matchingTwinForTarget) {
      state.switchSourceMode = 'spoken';
    }

    return {
      song,
      nativeReg,
      hasRichUnits,
      units,
      twins,
      stanzaTwins: displayTwins,
      selectedUnit,
      selectedChunk,
      targetRegOptions,
      matchingTwinForTarget
    };
  }

  function composeRemixText(ctx, vm) {
    const arenaId = ctx?.activeCard?.arena || ctx?.activeArenaMeta?.id || 'terrace';
    const slotMeta = ARENA_SLOT_FRAMES[arenaId] || ARENA_SLOT_FRAMES.terrace;
    const mode = state.remixRegisterMode === 'std' ? 'std' : 'local';
    const reg = vm.nativeReg;
    const opener = (slotMeta[mode] && slotMeta[mode][reg]) || slotMeta[mode].EN_YYC || '';
    const hook = (slotMeta.hook && slotMeta.hook[reg]) || slotMeta.hook.EN_YYC || '';
    const chunk = vm.selectedChunk;
    const chunkCore = chunk
      ? (mode === 'std' ? (chunk.spoken_std || chunk.spoken_local) : (chunk.spoken_local || chunk.spoken_std))
      : (ctx?.activeCard?.text ? stripTags(ctx.activeCard.text) : vm.song.pivotText || '');

    const targetReg = state.switchTargetReg || vm.targetRegOptions[0];
    const parallel = chunk?.spoken_parallels?.[targetReg];
    const switchTail = parallel
      ? `${parallel.gate ? parallel.gate + ': ' : ''}${mode === 'std' ? (parallel.std || '') : (parallel.local || '')}`
      : hook;

    // Include live studio card cue for the selected Lens if one exists
    const allCards = ctx?.studioState?.allCards || [];
    const lensCard = allCards.find(c =>
      c.lang === reg &&
      (c.arena || 'terrace') === arenaId &&
      (c.lens_id || '').toUpperCase() === state.remixLensId
    ) || allCards.find(c =>
      c.lang === reg &&
      (c.lens_id || '').toUpperCase() === state.remixLensId
    );
    const lensHintLine = lensCard ? stripTags(lensCard.delivery || '') : (LENS_CATALOG[state.remixLensId]?.cue || '');

    const rawStanzaLine = vm.selectedUnit?.lines?.[0]?.text || '';
    const rawLine2 = vm.selectedUnit?.lines?.[1]?.text || '';
    const regBridgeFlourish = {
      CZ_OVA: {
        std: 'Bez zbytečných okolků, držme se toho, co skutečně funguje.',
        local: 'Na rovinu, žádné divadlo kolem — bo tady musí motor čistě fachat sám.'
      },
      AT_VIE: {
        std: 'Bleiben wir ganz sachlich bei dem, was im Kern Substanz hat.',
        local: 'Geh bitte, lass die Vorsicht an der Garderobe — der Schmäh rennt eh von allein.'
      },
      RU_ALA: {
        std: 'Давайте говорить по существу, без лишней декорации.',
        local: 'Базару нет, родной — разговор по душам и всё делаем по красоте.'
      },
      EN_YYC: {
        std: 'Let us stay anchored in measurable results rather than hype.',
        local: 'Zero corporate polish, bud — open the garage door and give ’er full throttle.'
      },
      ES_SOT: {
        std: 'Mantengamos el foco en lo esencial sin rodeos innecesarios.',
        local: 'Sin postureo, tío — cartas sobre la mesa, que esto tiene duende de verdad.'
      }
    };
    const flourish = (regBridgeFlourish[reg] && regBridgeFlourish[reg][mode]) || '';

    let lines = [];
    if (state.remixVerbosity === 'punchy') {
      lines = [opener, chunkCore].filter(Boolean);
    } else if (state.remixVerbosity === 'verbose') {
      lines = [
        opener,
        rawStanzaLine ? `(${rawStanzaLine}${rawLine2 ? ' ' + rawLine2 : ''})` : '',
        chunkCore,
        flourish,
        switchTail,
        hook
      ].filter(Boolean);
    } else {
      lines = [opener, chunkCore, switchTail, hook].filter(Boolean);
    }

    return {
      arenaId,
      mode,
      verbosity: state.remixVerbosity,
      lens: LENS_CATALOG[state.remixLensId] || LENS_CATALOG.DEADPAN,
      lensCard,
      lensHintLine,
      composed: lines.join('\n')
    };
  }

  function stripTags(html) {
    return String(html || '').replace(/<[^>]+>/g, '').trim();
  }

  function rerender() {
    if (state.lastCtx && state.lastMountEl) {
      render(state.lastCtx, state.lastMountEl);
    }
  }

  function getAudioCueForStanza(stanzaId) {
    if (global.PolyglotUserVault && typeof global.PolyglotUserVault.getAudioCue === 'function') {
      return global.PolyglotUserVault.getAudioCue(stanzaId);
    }
    return null;
  }

  function renderHeader(vm) {
    const coverageLabel = vm.hasRichUnits
      ? `${vm.units.length} Real Stanzas · ${vm.twins.length} Song Twins`
      : `${vm.units.length} Stanzas (Basic)`;
    const hasMp3 = Boolean(state.audioObjectUrls[vm.song?.uid]);
    const hasCue = Boolean(getAudioCueForStanza(vm.selectedUnit?.stanza_id));

    const modeBtn = (mode, label, mobileLabel) => {
      const act = state.activeMode === mode;
      return `
        <button type="button" id="stzModeBtn_${mode}" onclick="StanzaStudioEngine.setMode('${mode}')"
          class="min-h-[44px] sm:min-h-0 px-2.5 sm:px-3 py-1 rounded-full text-[11px] sm:text-xs transition whitespace-nowrap ${
            act ? 'bg-[#8AB4F8]/20 text-[#D2E3FC] font-semibold' : 'text-[#9AA0A6] hover:text-[#E8EAED]'
          }">
          <span class="sm:hidden">${escHtml(mobileLabel)}</span>
          <span class="hidden sm:inline">${escHtml(label)}</span>
        </button>
      `;
    };

    return `
      <div class="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-2 sm:pb-3">
        <div class="hidden sm:flex items-center gap-2 min-w-0">
          ${regCodeBadge(vm.nativeReg)}
          <div class="min-w-0">
            <h2 class="text-sm sm:text-base font-semibold text-[#E8EAED] truncate">Stanza-to-Street Studio</h2>
            <p class="text-[11px] text-[#9AA0A6] truncate">${escHtml(vm.song.title || 'Song')} · ${escHtml(coverageLabel)}</p>
          </div>
        </div>
        <div class="flex flex-nowrap sm:flex-wrap items-center justify-between sm:justify-end gap-1.5 sm:gap-2 w-full sm:w-auto sm:ml-auto overflow-x-auto no-scrollbar">
          <div class="inline-flex items-center m3-segmented shrink-0" role="tablist" aria-label="Stanza Studio Modes">
            ${modeBtn('map', '1. Stanza Map', '1. Map')}
            ${modeBtn('switch', '2. Switch Drill', '2. Switch')}
            ${modeBtn('remix', '3. Dialect Remix', '3. Remix')}
          </div>
          <button type="button" id="stzZeroEnToggle" onclick="StanzaStudioEngine.toggleZeroEnglish()"
            aria-pressed="${state.zeroEnglish ? 'true' : 'false'}"
            data-zero-en-active="${state.zeroEnglish ? 'true' : 'false'}"
            class="min-h-[44px] sm:min-h-0 px-2.5 py-1 rounded-full border text-[11px] font-medium transition whitespace-nowrap shrink-0 ${
              state.zeroEnglish
                ? 'bg-[#81C995]/18 text-[#CEEAD6] border-[#81C995]/45 font-semibold'
                : 'bg-[#181E2B] hover:bg-[#202838] text-[#9AA0A6] hover:text-[#E8EAED] border-white/[0.08]'
            }">
            <span class="sm:hidden">${state.zeroEnglish ? 'Zero-EN' : 'EN'}</span>
            <span class="hidden sm:inline">${state.zeroEnglish ? 'Zero-EN: ON (Direct L2↔L3)' : 'EN: ON'}</span>
          </button>
          <button type="button" id="stzAudioToggleBtn" onclick="StanzaStudioEngine.toggleAudioDock()"
            aria-expanded="${state.audioDockOpen ? 'true' : 'false'}"
            class="min-h-[44px] sm:min-h-0 px-2.5 py-1 rounded-full border text-[11px] font-medium transition whitespace-nowrap shrink-0 ${
              state.audioDockOpen || hasMp3 || hasCue
                ? 'bg-[#FDD663]/16 text-[#FEF0C3] border-[#FDD663]/40 font-semibold'
                : 'bg-[#181E2B] hover:bg-[#202838] text-[#9AA0A6] hover:text-[#E8EAED] border-white/[0.08]'
            }">
            ${hasMp3 ? 'MP3 Ready' : hasCue ? 'Cue Saved' : 'MP3 Cue'}
          </button>
        </div>
      </div>
    `;
  }

  function renderAudioDock(vm) {
    if (!state.audioDockOpen) return '';
    const songUid = vm.song?.uid || '';
    const unit = vm.selectedUnit || {};
    const audioEntry = state.audioObjectUrls[songUid] || null;
    const cue = getAudioCueForStanza(unit.stanza_id);
    const startVal = cue ? cue.startSec : '';
    const endVal = cue && cue.endSec !== null && cue.endSec !== undefined ? cue.endSec : '';

    return `
      <div id="stzAudioDock" class="mt-3 p-3.5 rounded-xl bg-[#131822] border border-[#FDD663]/30 space-y-3 text-xs">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span class="text-[10px] mono uppercase tracking-wider text-[#FDD663]">Local Audio &amp; Stanza Timestamp Cues</span>
            <div class="text-xs font-medium text-[#E8EAED]">${escHtml(vm.song.title || 'Track')} · ${escHtml(unit.frame_label || unit.stanza_id || '')}</div>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <input id="stzAudioFileInput" type="file" accept="audio/*" class="hidden" onchange="StanzaStudioEngine.loadLocalAudioFile(this)" />
            <button type="button" onclick="document.getElementById('stzAudioFileInput')?.click()"
              class="min-h-[44px] sm:min-h-0 px-3 py-1 rounded-full bg-[#202838] hover:bg-[#2A354A] border border-white/[0.1] text-[#E8EAED] font-medium transition">
              ${audioEntry ? 'Swap MP3 / Audio' : 'Load Local MP3'}
            </button>
            ${audioEntry ? `
              <span class="mono text-[11px] text-[#81C995] truncate max-w-[160px]">${escHtml(audioEntry.fileName)}</span>
              <button type="button" id="stzRemoveAudioBtn" onclick="StanzaStudioEngine.removePersistedAudio()"
                class="min-h-[44px] sm:min-h-0 px-2.5 py-1 rounded-full bg-[#F28B82]/14 hover:bg-[#F28B82]/24 border border-[#F28B82]/35 text-[11px] text-[#FAD2CF] transition">
                Remove
              </button>
            ` : '<span class="text-[11px] text-[#9AA0A6]">No file loaded (TTS fallback ready)</span>'}
          </div>
        </div>
        ${audioEntry ? `
          <audio id="stzAudioPlayer" controls src="${escHtml(audioEntry.url)}" class="w-full h-9 rounded-lg"></audio>
        ` : ''}
        <div class="flex flex-wrap items-end gap-2">
          <label class="space-y-1">
            <span class="block text-[10px] mono uppercase text-[#9AA0A6]">Start (sec)</span>
            <input id="stzStartInput" type="number" step="0.1" min="0" value="${escHtml(startVal)}" placeholder="0.0"
              class="w-24 rounded-lg bg-[#181E2B] border border-white/[0.1] px-2.5 py-1.5 text-xs text-[#E8EAED] mono" />
          </label>
          <label class="space-y-1">
            <span class="block text-[10px] mono uppercase text-[#9AA0A6]">End (sec)</span>
            <input id="stzEndInput" type="number" step="0.1" min="0" value="${escHtml(endVal)}" placeholder="16.0"
              class="w-24 rounded-lg bg-[#181E2B] border border-white/[0.1] px-2.5 py-1.5 text-xs text-[#E8EAED] mono" />
          </label>
          ${audioEntry ? `
            <button type="button" id="stzSetStartBtn" onclick="StanzaStudioEngine.captureCuePoint('start')"
              class="px-2.5 py-1.5 rounded-lg bg-[#202838] hover:bg-[#2A354A] border border-white/[0.08] text-[11px] text-[#D2E3FC]">
              Mark Start
            </button>
            <button type="button" id="stzSetEndBtn" onclick="StanzaStudioEngine.captureCuePoint('end')"
              class="px-2.5 py-1.5 rounded-lg bg-[#202838] hover:bg-[#2A354A] border border-white/[0.08] text-[11px] text-[#D2E3FC]">
              Mark End
            </button>
          ` : ''}
          <button type="button" id="stzSaveCueBtn" onclick="StanzaStudioEngine.saveAudioCueFromInputs()"
            class="px-3 py-1.5 rounded-full bg-[#81C995]/20 hover:bg-[#81C995]/30 border border-[#81C995]/45 text-[11px] font-semibold text-[#CEEAD6] transition">
            Save Cue
          </button>
          <button type="button" id="stzPlayStanzaClipBtn" onclick="StanzaStudioEngine.playActiveStanzaAudio()"
            class="px-3 py-1.5 rounded-full bg-[#8AB4F8]/20 hover:bg-[#8AB4F8]/30 border border-[#8AB4F8]/45 text-[11px] font-semibold text-[#D2E3FC] transition">
            Play Stanza Clip
          </button>
          <button type="button" id="stzClearCueBtn" onclick="StanzaStudioEngine.clearActiveAudioCue()"
            class="px-2.5 py-1.5 rounded-full bg-[#181E2B] hover:bg-[#202838] border border-white/[0.08] text-[11px] text-[#9AA0A6] transition">
            Clear
          </button>
        </div>
        <div id="stzAudioCueFeedback" class="text-[11px] ${state.audioFeedbackNote ? 'text-[#81C995]' : 'text-[#9AA0A6]'}">
          ${escHtml(state.audioFeedbackNote || (cue ? `Saved cue: ${cue.startSec}s → ${cue.endSec !== null ? cue.endSec + 's' : 'end'}` : 'Load your own MP3 or save start/end timestamps per stanza into PolyglotUserVault.'))}
        </div>
      </div>
    `;
  }

  function renderMapMode(ctx, vm) {
    const unit = vm.selectedUnit;
    const chunk = vm.selectedChunk;

    const stanzaPills = vm.units.map((u, idx) => {
      const act = u.stanza_id === unit.stanza_id;
      return `
        <button type="button" data-stanza-id="${escHtml(u.stanza_id)}" onclick="StanzaStudioEngine.selectStanza('${escHtml(u.stanza_id)}')"
          class="px-3 py-1.5 rounded-xl border text-left transition shrink-0 ${
            act
              ? 'bg-[#8AB4F8]/18 border-[#8AB4F8]/45 text-[#D2E3FC]'
              : 'bg-[#181E2B] hover:bg-[#202838] border-white/[0.08] text-[#9AA0A6] hover:text-[#E8EAED]'
          }">
          <div class="text-[10px] mono uppercase tracking-wide opacity-80">${escHtml(u.role || 'STANZA')} · #${idx + 1}</div>
          <div class="text-xs font-medium truncate max-w-[170px]">${escHtml(u.frame_label || formatFrameTitle(u.pragmatic_frame))}</div>
        </button>
      `;
    }).join('');

    const lineCards = (unit.lines || []).map(ln => {
      const hasFf = Boolean(ln.false_friend_shield);
      const hasGram = Boolean(ln.grammar_tag);
      const hasGate = Boolean(ln.mlf_gate);
      return `
        <div class="p-3 rounded-xl bg-[#181E2B]/90 border border-white/[0.08] space-y-1.5">
          <div class="flex items-start justify-between gap-2">
            <p class="text-sm sm:text-base font-medium text-[#E8EAED] leading-snug">${escHtml(ln.text)}</p>
            <button type="button" data-speak-text="${escHtml(ln.text)}" data-speak-reg="${escHtml(vm.nativeReg)}"
              onclick="StanzaStudioEngine.speakFromEl(this)"
              class="shrink-0 px-2 py-1 rounded-full bg-[#202838] hover:bg-[#2A354A] text-[10px] text-[#D2E3FC] border border-white/[0.08] transition">
              Listen
            </button>
          </div>
          ${ln.stress_cue ? `<div class="text-[11px] text-[#9AA0A6]">Cadence: ${escHtml(ln.stress_cue)}</div>` : ''}
          ${!state.zeroEnglish && (ln.literal_en || ln.working_meaning) ? `
            <div data-en-gloss="true" class="pt-1 border-t border-white/[0.06] space-y-0.5 text-xs">
              ${ln.literal_en ? `<div class="text-[#9AA0A6]"><span class="text-[#D2E3FC] font-medium">Literal:</span> ${escHtml(ln.literal_en)}</div>` : ''}
              ${ln.working_meaning ? `<div class="text-[#E8EAED]"><span class="text-[#81C995] font-medium">Meaning:</span> ${escHtml(ln.working_meaning)}</div>` : ''}
            </div>
          ` : ''}
          ${(hasGram || hasFf || hasGate) ? `
            <div class="flex flex-wrap gap-1.5 pt-1">
              ${hasGram ? `<span class="px-2 py-0.5 rounded-full bg-[#8AB4F8]/14 border border-[#8AB4F8]/35 text-[10px] text-[#D2E3FC]">${escHtml(ln.grammar_tag)}</span>` : ''}
              ${hasFf ? `<span data-false-friend-shield="true" class="px-2 py-0.5 rounded-full bg-[#F28B82]/14 border border-[#F28B82]/40 text-[10px] text-[#F9DEDC]">${escHtml(ln.false_friend_shield)}</span>` : ''}
              ${hasGate ? `<span class="px-2 py-0.5 rounded-full bg-[#FDD663]/14 border border-[#FDD663]/35 text-[10px] text-[#FEF0C3]">MLF Gate: "${escHtml(ln.mlf_gate)}"</span>` : ''}
            </div>
          ` : ''}
        </div>
      `;
    }).join('');

    const chunkPanel = chunk ? `
      <div class="p-3.5 rounded-xl bg-[#131822] border border-[#8AB4F8]/30 space-y-2.5">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div class="text-[10px] mono uppercase tracking-wider text-[#8AB4F8]">Extracted Spoken Phrase</div>
            <div class="text-xs sm:text-sm font-semibold text-[#E8EAED]">${escHtml(chunk.label)}</div>
          </div>
          <div class="flex flex-wrap items-center gap-1.5">
            <button type="button" onclick="StanzaStudioEngine.setMode('switch')"
              class="px-3 py-1 rounded-full bg-[#8AB4F8]/18 hover:bg-[#8AB4F8]/28 text-[#D2E3FC] border border-[#8AB4F8]/40 text-[11px] font-semibold transition">
              Drill This Switch →
            </button>
            <button type="button" data-promote-chunk="true" onclick="StanzaStudioEngine.promoteToAtelier('chunk')"
              class="px-3 py-1 rounded-full bg-[#81C995]/16 hover:bg-[#81C995]/26 text-[#CEEAD6] border border-[#81C995]/40 text-[11px] font-semibold transition">
              Promote to Atelier 4-C →
            </button>
          </div>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
          <div class="p-2.5 rounded-lg bg-[#181E2B] border border-white/[0.08] space-y-1">
            <div class="text-[10px] mono uppercase text-[#9AA0A6]">Standard Form</div>
            <div class="text-[#E8EAED]">"${escHtml(chunk.spoken_std)}"</div>
          </div>
          <div class="p-2.5 rounded-lg bg-[#181E2B] border border-[#FDD663]/30 space-y-1">
            <div class="text-[10px] mono uppercase text-[#FDD663]">Local Street Form</div>
            <div class="text-[#E8EAED]">"${escHtml(chunk.spoken_local)}"</div>
          </div>
        </div>
        ${chunk.register_delta ? `<div class="text-[11px] text-[#9AA0A6]">Delta: ${escHtml(chunk.register_delta)}</div>` : ''}
      </div>
    ` : '';

    const twinCards = vm.stanzaTwins.length
      ? vm.stanzaTwins.map(tw => `
        <div data-twin-edge="${escHtml(tw.edge_id)}" class="p-3 rounded-xl bg-[#181E2B]/90 border border-white/[0.08] space-y-2">
          <div class="flex items-start justify-between gap-2">
            <div class="flex items-center gap-2 min-w-0">
              ${regCodeBadge(tw.target_register_id)}
              <div class="min-w-0">
                <div class="text-xs font-semibold text-[#E8EAED] truncate">${escHtml(tw.target_title)}</div>
                <div class="text-[10px] text-[#9AA0A6] truncate">${escHtml(formatFrameTitle(tw.shared_frame))} · Gate: "${escHtml(tw.mlf_gate)}"</div>
              </div>
            </div>
          </div>
          ${tw.target_preview_lines?.length ? `
            <p class="text-xs italic text-[#D2E3FC] bg-[#131822] rounded-lg px-2.5 py-2 border border-white/[0.06]">
              ${tw.target_preview_lines.map(l => escHtml(l)).join('<br>')}
            </p>
          ` : ''}
          ${!state.zeroEnglish && tw.bridge_note ? `<p data-en-gloss="true" class="text-[11px] text-[#9AA0A6]">${escHtml(tw.bridge_note)}</p>` : ''}
          <div class="flex flex-wrap gap-2 pt-0.5">
            <button type="button" data-twin-drill-edge="${escHtml(tw.edge_id)}"
              onclick="StanzaStudioEngine.jumpToTwinSwitch('${escHtml(tw.edge_id)}')"
              class="px-2.5 py-1 rounded-full bg-[#8AB4F8]/18 hover:bg-[#8AB4F8]/30 text-[#D2E3FC] border border-[#8AB4F8]/40 text-[11px] font-semibold transition">
              Drill Switch →
            </button>
            <button type="button" data-twin-open-song="${escHtml(tw.target_song_uid)}"
              onclick="StanzaStudioEngine.jumpToTwinSong('${escHtml(tw.target_song_uid)}', '${escHtml(tw.target_stanza_id)}')"
              class="px-2.5 py-1 rounded-full bg-[#202838] hover:bg-[#2A354A] text-[#E8EAED] border border-white/[0.08] text-[11px] font-medium transition">
              Open Song ↗
            </button>
          </div>
        </div>
      `).join('')
      : `<div class="p-3 rounded-xl bg-[#181E2B]/60 border border-white/[0.06] text-xs text-[#9AA0A6]">No cross-song twin links anchored for this track yet — switch directly via Switch Drill.</div>`;

    return `
      <div class="space-y-3.5 pt-3">
        ${state.zeroEnglish ? `
          <div class="px-3 py-1.5 rounded-lg bg-[#81C995]/12 border border-[#81C995]/30 text-[11px] text-[#CEEAD6] flex items-center justify-between gap-2">
            <span>Zero-EN Immersion Active — Direct L2↔L3 decoding without English translation</span>
            <button type="button" onclick="StanzaStudioEngine.toggleZeroEnglish()" class="underline text-xs font-semibold">Show EN</button>
          </div>
        ` : ''}
        <div class="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">${stanzaPills}</div>
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start">
          <div class="lg:col-span-7 space-y-2.5">${lineCards}${chunkPanel}</div>
          <div class="lg:col-span-5 space-y-2.5">
            <div class="flex items-center justify-between text-[11px] uppercase tracking-wider text-[#9AA0A6] mono">
              <span>Connected Songs (Cross-Anthem Twins)</span>
              <span>${vm.stanzaTwins.length}</span>
            </div>
            <div class="space-y-2.5">${twinCards}</div>
          </div>
        </div>
      </div>
    `;
  }

  function renderSwitchMode(ctx, vm) {
    const unit = vm.selectedUnit;
    const chunk = vm.selectedChunk;
    const tgtReg = state.switchTargetReg || vm.targetRegOptions[0];
    const twin = vm.matchingTwinForTarget;
    const hasTwin = Boolean(twin);
    const useTwin = state.switchSourceMode === 'twin' && hasTwin;

    const parallelObj = chunk?.spoken_parallels?.[tgtReg];
    const srcPrimary = (unit.lines || []).slice(0, 2).map(l => l.text).join('\n') || chunk?.spoken_local || '';
    const srcSpoken = chunk?.spoken_local || chunk?.spoken_std || srcPrimary;

    let tgtText = '';
    let gateText = chunk?.mlf_switch?.gate_token || 'ale';
    let gateNote = chunk?.mlf_switch?.gate_rule || 'Switch cleanly at the clause boundary.';

    if (useTwin && twin) {
      tgtText = (twin.target_preview_lines || []).join('\n') || twin.target_spoken_local || '';
      gateText = twin.mlf_gate || gateText;
      gateNote = state.zeroEnglish ? '' : (twin.bridge_note || gateNote);
    } else if (parallelObj) {
      tgtText = `${parallelObj.local}${parallelObj.std && parallelObj.std !== parallelObj.local ? `\nStd: ${parallelObj.std}` : ''}`;
      gateText = parallelObj.gate || gateText;
    } else {
      const bridge = ctx?.helpers?.findMatchingBridge ? ctx.helpers.findMatchingBridge(vm.nativeReg, tgtReg) : null;
      tgtText = ctx?.targetCard?.text ? stripTags(ctx.targetCard.text) : (bridge?.text || 'Switch directly into target register phrase.');
      gateNote = state.zeroEnglish ? '' : (bridge?.vocal_cue || gateNote);
    }

    const isReverse = state.switchDirection === 'tgt_to_src';
    const frontReg = isReverse ? tgtReg : vm.nativeReg;
    const backReg = isReverse ? vm.nativeReg : tgtReg;
    const frontTitle = isReverse
      ? (useTwin && twin ? `${twin.target_title} (${REG_CODES[frontReg]?.code || frontReg})` : `${REG_CODES[frontReg]?.label || frontReg} Trigger`)
      : `${vm.song.title || 'Anthem'} · ${(unit.role || 'STANZA')}`;
    const backTitle = isReverse
      ? `${vm.song.title || 'Anthem'} Return`
      : (useTwin && twin ? `${twin.target_title} (${twin.target_artist})` : `${REG_CODES[backReg]?.label || backReg} Parallel`);
    const frontText = isReverse ? tgtText : (useTwin ? srcPrimary : srcSpoken);
    const backText = isReverse ? (useTwin ? srcPrimary : srcSpoken) : tgtText;

    const targetChips = vm.targetRegOptions.map(reg => {
      const act = reg === tgtReg;
      const meta = REG_CODES[reg] || { code: reg, label: reg };
      return `
        <button type="button" data-stz-target-reg="${escHtml(reg)}" onclick="StanzaStudioEngine.setSwitchTarget('${escHtml(reg)}')"
          class="px-2.5 py-1 rounded-full border text-[11px] flex items-center gap-1.5 transition ${
            act
              ? 'bg-[#8AB4F8]/18 border-[#8AB4F8]/45 text-[#D2E3FC] font-semibold'
              : 'bg-[#181E2B] hover:bg-[#202838] border-white/[0.08] text-[#9AA0A6] hover:text-[#E8EAED]'
          }">
          <span class="m3-badge-code !h-4 !min-w-[20px] !text-[9px]">${escHtml(meta.code)}</span>
          <span class="hidden sm:inline">${escHtml(meta.label)}</span>
        </button>
      `;
    }).join('');

    const edgeId = `STZ_SW_${unit.stanza_id}_${tgtReg}`;
    const fsrsRec = global.PolyglotFSRS ? global.PolyglotFSRS.getRecord({ edgeId, cardUid: `${chunk?.chunk_id || unit.stanza_id}_${tgtReg}` }) : null;
    if (!state.switchRevealed && global.PolyglotVoiceShadow) {
      global.PolyglotVoiceShadow.startClock(edgeId);
    }
    const micRec = global.PolyglotVoiceShadow ? global.PolyglotVoiceShadow.getRecording(edgeId) : null;
    const isMicActive = global.PolyglotVoiceShadow ? global.PolyglotVoiceShadow.isRecording(edgeId) : false;
    const pitchSparkHtml = (micRec && global.PolyglotVoiceShadow && typeof global.PolyglotVoiceShadow.renderPitchSparklineSvg === 'function')
      ? global.PolyglotVoiceShadow.renderPitchSparklineSvg(edgeId)
      : '';
    const noiseOn = Boolean(global.PolyglotVoiceShadow && global.PolyglotVoiceShadow.isRoomNoiseOn && global.PolyglotVoiceShadow.isRoomNoiseOn());
    const fastOn = Boolean(global.PolyglotVoiceShadow && global.PolyglotVoiceShadow.isFastSpeechRate && global.PolyglotVoiceShadow.isFastSpeechRate());

    return `
      <div class="space-y-3.5 pt-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex flex-wrap items-center gap-1.5">${targetChips}</div>
          <div class="flex flex-wrap items-center gap-1.5 ml-auto">
            <button type="button" id="stzEarFirstToggle" onclick="StanzaStudioEngine.toggleEarFirstMode()"
              data-ear-first="${state.earFirstMode ? 'true' : 'false'}"
              aria-pressed="${state.earFirstMode ? 'true' : 'false'}"
              class="min-h-[44px] sm:min-h-0 px-2.5 py-1 rounded-full border text-[11px] transition ${
                state.earFirstMode
                  ? 'bg-[#FDD663]/18 border-[#FDD663]/45 text-[#FEF0C3] font-semibold'
                  : 'bg-[#181E2B] hover:bg-[#202838] border-white/[0.08] text-[#9AA0A6] hover:text-[#E8EAED]'
              }">
              ${state.earFirstMode ? 'Ear-First: ON' : 'Ear-First: OFF'}
            </button>
            <button type="button" id="stzNoiseToggleBtn" onclick="StanzaStudioEngine.toggleRoomNoise()"
              aria-pressed="${noiseOn ? 'true' : 'false'}"
              class="min-h-[44px] sm:min-h-0 px-2.5 py-1 rounded-full border text-[11px] transition ${
                noiseOn
                  ? 'bg-[#81C995]/18 border-[#81C995]/45 text-[#CEEAD6] font-semibold'
                  : 'bg-[#181E2B] hover:bg-[#202838] border-white/[0.08] text-[#9AA0A6] hover:text-[#E8EAED]'
              }">
              ${noiseOn ? 'Café Noise: ON' : 'Café Noise'}
            </button>
            <button type="button" id="stzSpeedToggleBtn" onclick="StanzaStudioEngine.toggleFastSpeed()"
              aria-pressed="${fastOn ? 'true' : 'false'}"
              class="min-h-[44px] sm:min-h-0 px-2.5 py-1 rounded-full border text-[11px] transition ${
                fastOn
                  ? 'bg-[#8AB4F8]/20 border-[#8AB4F8]/45 text-[#D2E3FC] font-semibold'
                  : 'bg-[#181E2B] hover:bg-[#202838] border-white/[0.08] text-[#9AA0A6] hover:text-[#E8EAED]'
              }">
              ${fastOn ? '1.15× Fast' : '0.95× Std'}
            </button>
            <button type="button" id="stzSwitchDirBtn" onclick="StanzaStudioEngine.toggleSwitchDirection()"
              data-switch-dir="${escHtml(state.switchDirection)}"
              class="px-2.5 py-1 rounded-full bg-[#181E2B] hover:bg-[#202838] border border-white/[0.08] text-[11px] text-[#E8EAED] transition">
              Direction: ${escHtml(REG_CODES[frontReg]?.code || frontReg)} → ${escHtml(REG_CODES[backReg]?.code || backReg)} ⇄
            </button>
            <div class="inline-flex items-center m3-segmented text-[11px]">
              ${hasTwin ? `
                <button type="button" onclick="StanzaStudioEngine.setSwitchSourceMode('twin')"
                  class="px-2.5 py-1 rounded-full transition ${useTwin ? 'bg-[#8AB4F8]/20 text-[#D2E3FC] font-semibold' : 'text-[#9AA0A6] hover:text-[#E8EAED]'}">
                  Song Twin
                </button>
              ` : ''}
              <button type="button" onclick="StanzaStudioEngine.setSwitchSourceMode('spoken')"
                class="px-2.5 py-1 rounded-full transition ${!useTwin ? 'bg-[#8AB4F8]/20 text-[#D2E3FC] font-semibold' : 'text-[#9AA0A6] hover:text-[#E8EAED]'}">
                Spoken Parallel
              </button>
            </div>
          </div>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
          <!-- Half 1: Matrix Frame -->
          <div class="lg:col-span-5 p-4 rounded-xl bg-[#181E2B] border border-white/[0.08] flex flex-col justify-between gap-3">
            <div class="space-y-2">
              <div class="flex items-center justify-between gap-2">
                <div class="flex items-center gap-2">
                  ${regCodeBadge(frontReg)}
                  <span class="text-xs font-semibold text-[#D2E3FC]">${escHtml(frontTitle)}</span>
                </div>
                <button type="button" data-speak-text="${escHtml(frontText)}" data-speak-reg="${escHtml(frontReg)}"
                  onclick="StanzaStudioEngine.speakFromEl(this)"
                  class="px-2.5 py-1 rounded-full bg-[#202838] hover:bg-[#2A354A] text-[11px] text-[#E8EAED] border border-white/[0.08]">
                  Listen
                </button>
              </div>
              <p id="stzSwitchMatrixText"
                class="text-sm sm:text-base leading-relaxed whitespace-pre-line transition ${state.earFirstMode && !state.earMatrixPeeked ? 'blur-sm select-none text-[#9AA0A6]' : 'text-[#E8EAED]'}">${escHtml(frontText)}</p>
              ${state.earFirstMode && !state.earMatrixPeeked ? `
                <div class="flex flex-wrap items-center gap-2 pt-1">
                  <button type="button" id="stzEarPlayBtn" onclick="StanzaStudioEngine.playActiveStanzaAudio()"
                    class="px-3 py-1 rounded-full bg-[#FDD663]/18 hover:bg-[#FDD663]/28 border border-[#FDD663]/45 text-[11px] font-semibold text-[#FEF0C3] transition">
                    Play Audio Cue
                  </button>
                  <button type="button" id="stzPeekMatrixBtn" onclick="StanzaStudioEngine.peekEarMatrix()"
                    class="px-3 py-1 rounded-full bg-[#202838] hover:bg-[#2A354A] border border-white/[0.08] text-[11px] text-[#E8EAED] transition">
                    Peek Text
                  </button>
                </div>
              ` : ''}
            </div>
            <div class="text-[11px] text-[#9AA0A6]">${state.earFirstMode ? 'Ear-First Mode · Listen before peeking text' : 'Half 1 · Matrix Frame (Anchor Out Loud)'}</div>
          </div>

          <!-- MLF Gate Bridge -->
          <div class="lg:col-span-2 p-3 rounded-xl bg-[#131822] border border-[#FDD663]/35 flex flex-col items-center justify-center text-center gap-1.5">
            <span class="text-[10px] mono uppercase tracking-wider text-[#FDD663]">MLF Switch Gate</span>
            <span class="px-2.5 py-1 rounded-full bg-[#FDD663]/16 border border-[#FDD663]/40 text-xs font-semibold text-[#FEF0C3]">"${escHtml(gateText)}"</span>
            ${!state.zeroEnglish && gateNote ? `<p data-en-gloss="true" class="text-[10px] text-[#9AA0A6] leading-snug">${escHtml(gateNote)}</p>` : ''}
          </div>

          <!-- Half 2: Target Recall -->
          <div class="lg:col-span-5 p-4 rounded-xl bg-[#181E2B] border ${state.switchRevealed ? 'border-[#81C995]/40' : 'border-[#8AB4F8]/35'} flex flex-col justify-between gap-3">
            <div class="space-y-2">
              <div class="flex items-center justify-between gap-2">
                <div class="flex items-center gap-2">
                  ${regCodeBadge(backReg)}
                  <span class="text-xs font-semibold text-[#CEEAD6]">${escHtml(backTitle)}</span>
                </div>
                ${state.switchRevealed ? `
                  <button type="button" data-speak-text="${escHtml(backText)}" data-speak-reg="${escHtml(backReg)}"
                    onclick="StanzaStudioEngine.speakFromEl(this)"
                    class="px-2.5 py-1 rounded-full bg-[#202838] hover:bg-[#2A354A] text-[11px] text-[#E8EAED] border border-white/[0.08]">
                    Listen
                  </button>
                ` : ''}
              </div>
              <p id="stzSwitchTargetText"
                class="text-sm sm:text-base leading-relaxed whitespace-pre-line transition ${state.switchRevealed ? 'text-[#E8EAED]' : 'blur-sm select-none text-[#9AA0A6]'}">${escHtml(backText)}</p>
            </div>

            <div class="flex flex-wrap items-center gap-2">
              <button type="button" id="stzMicBtn" onclick="StanzaStudioEngine.toggleSwitchMic('${escHtml(edgeId)}')"
                class="min-h-[44px] sm:min-h-0 px-3 py-1.5 rounded-full border text-xs font-medium transition ${
                  isMicActive
                    ? 'bg-[#F28B82]/25 border-[#F28B82] text-[#FAD2CF]'
                    : micRec
                      ? 'bg-[#81C995]/18 border-[#81C995]/45 text-[#CEEAD6]'
                      : 'bg-[#202838] hover:bg-[#2A354A] border-white/[0.1] text-[#E8EAED]'
                }">
                ${isMicActive ? '⏹ Stop Mic' : micRec ? '🎙 Re-Record Switch' : '🎙 Speak Switch'}
              </button>
              ${micRec ? `
                <button type="button" id="stzAbPlayBtn" onclick="StanzaStudioEngine.playSwitchAB('${escHtml(edgeId)}')"
                  class="min-h-[44px] sm:min-h-0 px-3 py-1.5 rounded-full bg-[#8AB4F8]/18 hover:bg-[#8AB4F8]/28 border border-[#8AB4F8]/40 text-xs font-semibold text-[#D2E3FC] transition">
                  ⇄ A/B Replay
                </button>
                ${pitchSparkHtml}
                <span class="mono text-[11px] ${micRec.f0DeltaSt !== null && micRec.f0DeltaSt <= -2.5 ? 'text-[#81C995]' : 'text-[#FDD663]'}">${escHtml(micRec.f0Verdict)}</span>
                ${micRec.lexicalVerdict ? `<span data-lexical-verdict="true" class="mono text-[11px] text-[#8AB4F8]">${escHtml(micRec.lexicalVerdict)}</span>` : ''}
              ` : ''}
            </div>

            ${!state.switchRevealed ? `
              <button type="button" id="stzRevealSwitchBtn" onclick="StanzaStudioEngine.revealSwitch()"
                class="w-full py-2 px-3 rounded-full bg-[#8AB4F8]/20 hover:bg-[#8AB4F8]/30 text-[#D2E3FC] border border-[#8AB4F8]/45 text-xs font-semibold transition">
                Speak Switch Out Loud → Reveal Target
              </button>
            ` : `
              <div class="space-y-2">
                <div class="flex items-center justify-between gap-2 text-[11px] text-[#9AA0A6]">
                  <span>Grade Switch Recall (FSRS)</span>
                  <span class="mono text-[#81C995]">${fsrsRec ? `S=${Number(fsrsRec.stability).toFixed(1)}d · R=${Math.round(fsrsRec.retrievability)}%` : 'New Switch Edge'}</span>
                </div>
                <div class="grid grid-cols-5 gap-1.5">
                  ${[1, 2, 3, 4, 5].map(score => `
                    <button type="button" data-stz-grade="${score}" onclick="StanzaStudioEngine.gradeSwitch(${score})"
                      class="py-1.5 rounded-lg border text-xs font-semibold transition ${
                        score >= 4
                          ? 'bg-[#81C995]/14 hover:bg-[#81C995]/26 border-[#81C995]/40 text-[#CEEAD6]'
                          : score === 3
                            ? 'bg-[#FDD663]/14 hover:bg-[#FDD663]/24 border-[#FDD663]/35 text-[#FEF0C3]'
                            : 'bg-[#F28B82]/14 hover:bg-[#F28B82]/24 border-[#F28B82]/35 text-[#F9DEDC]'
                      }">
                      ${score}
                    </button>
                  `).join('')}
                </div>
              </div>
            `}
          </div>
        </div>
        ${state.lastGradeNote ? `<div id="stzSwitchFeedback" class="text-xs text-[#81C995] mono">${escHtml(state.lastGradeNote)}</div>` : '<div id="stzSwitchFeedback" class="text-xs text-[#9AA0A6]">Speak Half 1 + Gate, produce Half 2 from memory, then reveal and grade.</div>'}
      </div>
    `;
  }

  function renderRemixMode(ctx, vm) {
    const comp = composeRemixText(ctx, vm);
    const draftKey = `${vm.song.uid}::${vm.selectedUnit.stanza_id}::${comp.arenaId}::${comp.mode}::${state.remixVerbosity}::${state.remixLensId}::${state.switchTargetReg}`;
    if (state.remixDraftKey !== draftKey) {
      state.remixDraftKey = draftKey;
      state.remixDraftText = comp.composed;
    }

    const verbosityPills = [
      { id: 'punchy', label: 'Punchy' },
      { id: 'riff', label: 'Expressive Riff' },
      { id: 'verbose', label: 'Full Storytelling' }
    ].map(v => {
      const act = state.remixVerbosity === v.id;
      return `
        <button type="button" id="stzVerbosity_${v.id}" onclick="StanzaStudioEngine.setRemixVerbosity('${v.id}')"
          class="px-2.5 py-1 rounded-full text-[11px] transition whitespace-nowrap ${
            act ? 'bg-[#81C995]/20 text-[#CEEAD6] font-semibold' : 'text-[#9AA0A6] hover:text-[#E8EAED]'
          }">
          ${escHtml(v.label)}
        </button>
      `;
    }).join('');

    const lensPills = Object.values(LENS_CATALOG).map(l => {
      const act = l.id === state.remixLensId;
      return `
        <button type="button" id="stzLensBtn_${l.id}" onclick="StanzaStudioEngine.setRemixLens('${l.id}')"
          class="px-2.5 py-1 rounded-full border text-[11px] transition ${
            act
              ? 'bg-[#8AB4F8]/18 border-[#8AB4F8]/45 text-[#D2E3FC] font-semibold'
              : 'bg-[#181E2B] hover:bg-[#202838] border-white/[0.08] text-[#9AA0A6] hover:text-[#E8EAED]'
          }">
          ${escHtml(l.label)}
        </button>
      `;
    }).join('');

    const arenaLabel = ctx?.activeArenaMeta?.short_label || ctx?.activeArenaMeta?.label || comp.arenaId;
    const regDelta = vm.selectedChunk?.register_delta || '';

    return `
      <div class="space-y-3.5 pt-3">
        <div class="flex flex-wrap items-center justify-between gap-2.5">
          <div class="flex flex-wrap items-center gap-2">
            <span class="px-2.5 py-1 rounded-full bg-[#181E2B] border border-white/[0.08] text-[11px] text-[#D2E3FC]">
              Arena: ${escHtml(arenaLabel)}
            </span>
            <div class="inline-flex items-center m3-segmented text-[11px]">
              <button type="button" id="stzRemixReg_local" onclick="StanzaStudioEngine.setRemixRegisterMode('local')"
                class="px-2.5 py-1 rounded-full transition ${state.remixRegisterMode === 'local' ? 'bg-[#FDD663]/20 text-[#FEF0C3] font-semibold' : 'text-[#9AA0A6] hover:text-[#E8EAED]'}">
                Local Dialect
              </button>
              <button type="button" id="stzRemixReg_std" onclick="StanzaStudioEngine.setRemixRegisterMode('std')"
                class="px-2.5 py-1 rounded-full transition ${state.remixRegisterMode === 'std' ? 'bg-[#8AB4F8]/20 text-[#D2E3FC] font-semibold' : 'text-[#9AA0A6] hover:text-[#E8EAED]'}">
                Standard Formal
              </button>
            </div>
            <div class="inline-flex items-center m3-segmented text-[11px]" aria-label="Verbosity Depth">
              ${verbosityPills}
            </div>
          </div>
          <div class="flex flex-wrap items-center gap-1.5">${lensPills}</div>
        </div>

        <div class="p-3.5 rounded-xl bg-[#181E2B] border border-white/[0.08] space-y-2.5">
          <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span class="font-semibold text-[#E8EAED]">Playful Lyric-to-Arena Dialect Remix (${escHtml(comp.lens.label)} · ${state.remixRegisterMode === 'local' ? 'Street Dialect' : 'Standard'})</span>
            ${comp.lensCard?.counters_state ? `<span class="px-2 py-0.5 rounded-full bg-[#F28B82]/14 border border-[#F28B82]/35 text-[10px] text-[#F9DEDC]">Counters: ${escHtml(comp.lensCard.counters_state)}</span>` : ''}
          </div>
          <p class="text-[11px] text-[#9AA0A6]">Delivery Cue: ${escHtml(comp.lensHintLine)}</p>
          ${!state.zeroEnglish && regDelta ? `<p data-en-gloss="true" class="text-[11px] text-[#D2E3FC]">Register Shift: ${escHtml(regDelta)}</p>` : ''}
          <textarea id="stzRemixEditor" rows="5" oninput="StanzaStudioEngine.updateRemixDraft(this.value)"
            class="w-full rounded-xl bg-[#131822] border border-white/[0.1] focus:border-[#8AB4F8]/60 focus:outline-none p-3 text-sm text-[#E8EAED] leading-relaxed">${escHtml(state.remixDraftText)}</textarea>
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex flex-wrap items-center gap-2">
              <button type="button" onclick="StanzaStudioEngine.speakText(document.getElementById('stzRemixEditor')?.value || '', '${escHtml(vm.nativeReg)}')"
                class="px-3 py-1.5 rounded-full bg-[#202838] hover:bg-[#2A354A] border border-white/[0.08] text-xs text-[#E8EAED] transition">
                Listen Riff
              </button>
              <button type="button" id="stzSaveRemixBtn" onclick="StanzaStudioEngine.saveRemixToDeck()"
                class="px-3.5 py-1.5 rounded-full bg-[#202838] hover:bg-[#2A354A] border border-white/[0.12] text-xs font-medium text-[#E8EAED] transition">
                Save to Custom Deck
              </button>
              <button type="button" id="stzPromoteAtelierBtn" onclick="StanzaStudioEngine.promoteToAtelier('remix')"
                class="px-3.5 py-1.5 rounded-full bg-[#81C995]/20 hover:bg-[#81C995]/30 border border-[#81C995]/45 text-xs font-semibold text-[#CEEAD6] transition">
                Promote to Atelier 4-C →
              </button>
            </div>
            <span id="stzRemixSaveFeedback" class="text-[11px] ${state.lastSaveNote ? 'text-[#81C995]' : 'text-[#9AA0A6]'}">
              ${escHtml(state.lastSaveNote || 'Play with dialect & verbosity here, then promote into Atelier for deep 4-C drilling.')}
            </span>
          </div>
        </div>
      </div>
    `;
  }

  function hydratePersistedAudioForSong(songUid) {
    if (!songUid || state.audioObjectUrls[songUid] || state.audioHydratedKeys[songUid]) return;
    state.audioHydratedKeys[songUid] = true;
    if (!global.PolyglotAudioStore || typeof global.PolyglotAudioStore.getAudio !== 'function') return;
    global.PolyglotAudioStore.getAudio(songUid).then((rec) => {
      if (!rec || !rec.blob || state.audioObjectUrls[songUid]) return;
      state.audioObjectUrls[songUid] = {
        url: URL.createObjectURL(rec.blob),
        fileName: rec.fileName || 'saved-track.mp3'
      };
      state.audioFeedbackNote = `Restored saved MP3 "${rec.fileName || 'track'}" from device storage.`;
      rerender();
    }).catch(() => {});
  }

  function render(ctx, mountEl) {
    if (!mountEl || !ctx) return;
    state.lastCtx = ctx;
    state.lastMountEl = mountEl;
    const vm = resolveViewModel(ctx);
    hydratePersistedAudioForSong(vm.song?.uid);

    let bodyHtml = '';
    if (state.activeMode === 'switch') {
      bodyHtml = renderSwitchMode(ctx, vm);
    } else if (state.activeMode === 'remix') {
      bodyHtml = renderRemixMode(ctx, vm);
    } else {
      bodyHtml = renderMapMode(ctx, vm);
    }

    mountEl.innerHTML = renderHeader(vm) + renderAudioDock(vm) + bodyHtml;
    const player = document.getElementById('stzAudioPlayer');
    if (player) {
      player.ontimeupdate = () => {
        if (state.activeAudioStopAt !== null && player.currentTime >= state.activeAudioStopAt) {
          player.pause();
          state.activeAudioStopAt = null;
        }
      };
    }
  }

  const engineApi = {
    render,
    getState() {
      return {
        activeMode: state.activeMode,
        zeroEnglish: state.zeroEnglish,
        earFirstMode: state.earFirstMode,
        earMatrixPeeked: state.earMatrixPeeked,
        audioDockOpen: state.audioDockOpen,
        selectedStanzaId: state.selectedStanzaId,
        selectedChunkId: state.selectedChunkId,
        switchDirection: state.switchDirection,
        switchTargetReg: state.switchTargetReg,
        switchSourceMode: state.switchSourceMode,
        switchRevealed: state.switchRevealed,
        remixRegisterMode: state.remixRegisterMode,
        remixVerbosity: state.remixVerbosity,
        remixLensId: state.remixLensId
      };
    },
    setMode(mode) {
      state.activeMode = ['map', 'switch', 'remix'].includes(mode) ? mode : 'map';
      state.switchRevealed = false;
      state.earMatrixPeeked = false;
      rerender();
    },
    toggleZeroEnglish() {
      state.zeroEnglish = !state.zeroEnglish;
      rerender();
    },
    toggleAudioDock() {
      state.audioDockOpen = !state.audioDockOpen;
      rerender();
    },
    loadLocalAudioFile(inputEl) {
      const file = inputEl && inputEl.files && inputEl.files[0];
      if (!file) return;
      const vm = resolveViewModel(state.lastCtx || {});
      const songUid = vm.song?.uid || 'SONG';
      const prev = state.audioObjectUrls[songUid];
      if (prev && prev.url) {
        try { URL.revokeObjectURL(prev.url); } catch (_) { }
      }
      state.audioObjectUrls[songUid] = {
        url: URL.createObjectURL(file),
        fileName: file.name
      };
      state.audioHydratedKeys[songUid] = true;
      if (global.PolyglotAudioStore && typeof global.PolyglotAudioStore.putAudio === 'function') {
        global.PolyglotAudioStore.putAudio(songUid, file, file.name).catch(() => {});
      }
      state.audioFeedbackNote = `Saved "${file.name}" for ${vm.song?.title || songUid} (persists offline).`;
      state.audioDockOpen = true;
      rerender();
    },
    removePersistedAudio() {
      const vm = resolveViewModel(state.lastCtx || {});
      const songUid = vm.song?.uid || 'SONG';
      const prev = state.audioObjectUrls[songUid];
      if (prev && prev.url) {
        try { URL.revokeObjectURL(prev.url); } catch (_) { }
      }
      delete state.audioObjectUrls[songUid];
      state.audioHydratedKeys[songUid] = true;
      if (global.PolyglotAudioStore && typeof global.PolyglotAudioStore.deleteAudio === 'function') {
        global.PolyglotAudioStore.deleteAudio(songUid).catch(() => {});
      }
      state.audioFeedbackNote = `Removed saved audio for ${vm.song?.title || songUid}.`;
      rerender();
    },
    captureCuePoint(which) {
      const player = document.getElementById('stzAudioPlayer');
      const sec = player ? Number(player.currentTime || 0).toFixed(1) : '0.0';
      const inp = document.getElementById(which === 'end' ? 'stzEndInput' : 'stzStartInput');
      if (inp) inp.value = sec;
    },
    saveAudioCueFromInputs() {
      const vm = resolveViewModel(state.lastCtx || {});
      const stanzaId = vm.selectedUnit?.stanza_id;
      if (!stanzaId) return;
      const startVal = document.getElementById('stzStartInput')?.value;
      const endVal = document.getElementById('stzEndInput')?.value;
      if (global.PolyglotUserVault && typeof global.PolyglotUserVault.saveAudioCue === 'function') {
        const saved = global.PolyglotUserVault.saveAudioCue(stanzaId, {
          startSec: startVal === '' ? 0 : Number(startVal),
          endSec: endVal === '' ? null : Number(endVal),
          label: vm.selectedUnit?.frame_label || stanzaId
        });
        state.audioFeedbackNote = `Saved cue for ${stanzaId}: ${saved.startSec}s → ${saved.endSec !== null ? saved.endSec + 's' : 'end'}`;
      }
      rerender();
    },
    clearActiveAudioCue() {
      const vm = resolveViewModel(state.lastCtx || {});
      const stanzaId = vm.selectedUnit?.stanza_id;
      if (stanzaId && global.PolyglotUserVault && typeof global.PolyglotUserVault.clearAudioCue === 'function') {
        global.PolyglotUserVault.clearAudioCue(stanzaId);
      }
      state.activeAudioStopAt = null;
      state.audioFeedbackNote = `Cleared timestamp cue for ${stanzaId || 'stanza'}.`;
      rerender();
    },
    playActiveStanzaAudio() {
      const vm = resolveViewModel(state.lastCtx || {});
      const songUid = vm.song?.uid || '';
      const unit = vm.selectedUnit || {};
      const cue = getAudioCueForStanza(unit.stanza_id);
      const player = document.getElementById('stzAudioPlayer');
      const hasMp3 = Boolean(state.audioObjectUrls[songUid]);
      if (hasMp3 && player) {
        player.currentTime = cue ? Number(cue.startSec || 0) : 0;
        state.activeAudioStopAt = cue && cue.endSec !== null ? Number(cue.endSec) : null;
        player.play().catch(() => { });
        return;
      }
      const fallbackText = (unit.lines || []).map(l => l.text).join('. ');
      this.speakText(fallbackText, vm.nativeReg);
    },
    toggleEarFirstMode() {
      state.earFirstMode = !state.earFirstMode;
      state.earMatrixPeeked = false;
      rerender();
    },
    toggleRoomNoise() {
      if (global.PolyglotVoiceShadow && typeof global.PolyglotVoiceShadow.toggleRoomNoise === 'function') {
        global.PolyglotVoiceShadow.toggleRoomNoise();
      }
      rerender();
    },
    toggleFastSpeed() {
      if (global.PolyglotVoiceShadow && typeof global.PolyglotVoiceShadow.toggleFastSpeechRate === 'function') {
        global.PolyglotVoiceShadow.toggleFastSpeechRate();
      }
      rerender();
    },
    peekEarMatrix() {
      state.earMatrixPeeked = true;
      const vm = resolveViewModel(state.lastCtx || {});
      const tgtReg = state.switchTargetReg || vm.targetRegOptions?.[0] || 'AT_VIE';
      const edgeId = `STZ_SW_${vm.selectedUnit?.stanza_id || 'STZ'}_${tgtReg}`;
      if (global.PolyglotVoiceShadow) {
        global.PolyglotVoiceShadow.markHint(edgeId);
      }
      rerender();
    },
    toggleSwitchMic(edgeId) {
      const vs = global.PolyglotVoiceShadow;
      if (!vs || !edgeId) return;
      if (vs.isRecording(edgeId)) {
        vs.stopRecording(edgeId);
        rerender();
        return;
      }
      const vm = resolveViewModel(state.lastCtx || {});
      const tgtReg = state.switchTargetReg || vm.targetRegOptions?.[0] || 'AT_VIE';
      const parallelObj = vm.selectedChunk?.spoken_parallels?.[tgtReg];
      const srcLine = vm.selectedChunk?.spoken_local || vm.selectedChunk?.native_line || '';
      const tgtLine = parallelObj?.local || srcLine;
      const isReverse = state.switchDirection === 'tgt_to_src';
      vs.startClock(edgeId);
      vs.startRecording(edgeId, {
        targetText: isReverse ? srcLine : tgtLine,
        regId: isReverse ? (vm.song?.register_id || 'CZ_OVA') : tgtReg,
        onUpdate: (info) => {
          if (info && !info.recordingInProgress) {
            state.switchRevealed = true;
          }
          rerender();
        }
      }).then((res) => {
        if (res && !res.ok) {
          state.lastGradeNote = res.error || 'Microphone unavailable.';
          rerender();
        }
      });
    },
    playSwitchAB(edgeId) {
      const vs = global.PolyglotVoiceShadow;
      if (!vs || !edgeId) return;
      const vm = resolveViewModel(state.lastCtx || {});
      const tgtReg = state.switchTargetReg || vm.targetRegOptions?.[0] || 'AT_VIE';
      const parallelObj = vm.selectedChunk?.spoken_parallels?.[tgtReg];
      const nativeText = parallelObj?.local || vm.selectedChunk?.spoken_local || '';
      vs.playAB(edgeId, { nativeText, regId: tgtReg });
    },
    selectStanza(stanzaId) {
      state.selectedStanzaId = stanzaId || null;
      state.selectedChunkId = null;
      state.switchRevealed = false;
      state.earMatrixPeeked = false;
      state.audioFeedbackNote = '';
      state.remixDraftKey = '';
      rerender();
    },
    selectChunk(chunkId) {
      state.selectedChunkId = chunkId || null;
      state.switchRevealed = false;
      state.earMatrixPeeked = false;
      state.remixDraftKey = '';
      rerender();
    },
    setSwitchTarget(regId) {
      state.switchTargetReg = regId || null;
      state.switchRevealed = false;
      state.earMatrixPeeked = false;
      state.remixDraftKey = '';
      if (state.lastCtx?.helpers?.selectSwitchTarget) {
        state.lastCtx.helpers.selectSwitchTarget(regId);
        return;
      }
      rerender();
    },
    toggleSwitchDirection() {
      state.switchDirection = state.switchDirection === 'src_to_tgt' ? 'tgt_to_src' : 'src_to_tgt';
      state.switchRevealed = false;
      state.earMatrixPeeked = false;
      rerender();
    },
    setSwitchSourceMode(srcMode) {
      state.switchSourceMode = srcMode === 'spoken' ? 'spoken' : 'twin';
      state.switchRevealed = false;
      state.earMatrixPeeked = false;
      rerender();
    },
    revealSwitch() {
      state.switchRevealed = true;
      rerender();
    },
    gradeSwitch(score) {
      const sNum = Math.max(1, Math.min(5, Number(score) || 3));
      const vm = resolveViewModel(state.lastCtx || {});
      const stanzaId = vm.selectedUnit?.stanza_id || 'STZ';
      const chunkId = vm.selectedChunk?.chunk_id || stanzaId;
      const tgtReg = state.switchTargetReg || 'AT_VIE';
      const edgeId = `STZ_SW_${stanzaId}_${tgtReg}`;
      const cardUid = `${chunkId}_${tgtReg}`;

      if (global.PolyglotFSRS) {
        const prev = global.PolyglotFSRS.getRecord({ edgeId, cardUid }) || { stability: 3.2, weight: 0.72, drills: 0 };
        const factor = sNum === 5 ? 1.45 : sNum === 4 ? 1.25 : sNum === 3 ? 1.08 : sNum === 2 ? 0.72 : 0.55;
        const nextStability = Number(Math.max(1.2, Number(prev.stability || 3.2) * factor).toFixed(2));
        const nextWeight = Number(Math.max(0.15, Math.min(0.99, Number(prev.weight ?? 0.72) + (sNum - 3) * 0.07)).toFixed(2));
        const nextRetr = sNum >= 4 ? 99 : sNum === 3 ? 91 : sNum === 2 ? 78 : 62;
        const meta = global.PolyglotVoiceShadow ? global.PolyglotVoiceShadow.getClockMeta(edgeId) : null;
        const noiseActive = Boolean(global.PolyglotVoiceShadow?.isRoomNoiseOn && global.PolyglotVoiceShadow.isRoomNoiseOn());
        const usePolicy = Boolean(meta && (state.earFirstMode || meta.recorded || meta.hintUsed || noiseActive));
        const rec = global.PolyglotFSRS.recordGrade({
          edgeId,
          cardUid,
          score: sNum,
          weight: nextWeight,
          stability: nextStability,
          retrievability: nextRetr,
          drills: Number(prev.drills || 0) + 1,
          daysAgo: 0,
          ...(usePolicy ? {
            latencyMs: meta.latencyMs,
            hintUsed: meta.hintUsed,
            verifiedBy: meta.recorded ? 'mic' : 'ear',
            channel: meta.recorded ? 'mouth' : 'ear',
            f0DeltaSt: meta.recording?.f0DeltaSt ?? null,
            noiseVerified: noiseActive
          } : {})
        });
        const capTag = rec?.capReason ? ` [${rec.capReason}]` : (rec?.verifiedBy === 'mic' ? ' [Mic ✓]' : '');
        state.lastGradeNote = `Saved ${rec?.lastGrade || sNum}/5 to ${edgeId} (S=${Number(rec?.stability || nextStability).toFixed(1)}d)${capTag}`;
      } else {
        state.lastGradeNote = `Recorded ${sNum}/5 for ${edgeId}`;
      }
      rerender();
    },
    jumpToTwinSwitch(twinEdgeId) {
      const vm = resolveViewModel(state.lastCtx || {});
      const twin = (vm.twins || []).find(t => t.edge_id === twinEdgeId);
      if (twin) {
        state.selectedStanzaId = twin.source_stanza_id;
        state.switchTargetReg = twin.target_register_id;
        state.switchSourceMode = 'twin';
      }
      state.activeMode = 'switch';
      state.switchRevealed = false;
      rerender();
    },
    jumpToTwinSong(targetSongUid, targetStanzaId) {
      const anthems = state.lastCtx?.allAnthems || [];
      const idx = anthems.findIndex(a => a.uid === targetSongUid);
      state.selectedStanzaId = targetStanzaId || null;
      state.pendingStanzaId = targetStanzaId || null;
      state.selectedChunkId = null;
      state.activeMode = 'map';
      if (idx >= 0 && state.lastCtx?.helpers?.selectTrack) {
        state.lastCtx.helpers.selectTrack(idx);
      } else {
        rerender();
      }
    },
    setRemixRegisterMode(mode) {
      state.remixRegisterMode = mode === 'std' ? 'std' : 'local';
      state.remixDraftKey = '';
      rerender();
    },
    setRemixVerbosity(level) {
      state.remixVerbosity = ['punchy', 'riff', 'verbose'].includes(level) ? level : 'riff';
      state.remixDraftKey = '';
      rerender();
    },
    promoteToAtelier(source) {
      const ctx = state.lastCtx || {};
      const vm = resolveViewModel(ctx);
      const arenaId = ctx?.activeCard?.arena || ctx?.activeArenaMeta?.id || 'terrace';
      const chunk = vm.selectedChunk;
      const editorEl = document.getElementById('stzRemixEditor');
      const phrase = source === 'remix'
        ? String((editorEl ? editorEl.value : state.remixDraftText) || chunk?.spoken_local || '').trim()
        : String(chunk?.spoken_local || chunk?.spoken_std || (vm.selectedUnit?.lines?.[0]?.text) || '').trim();
      const payload = {
        phrase,
        spokenStd: chunk?.spoken_std || phrase,
        spokenLocal: chunk?.spoken_local || phrase,
        registerId: vm.nativeReg,
        arenaId,
        sourceSongTitle: vm.song.title || 'Anthem',
        stanzaId: vm.selectedUnit?.stanza_id || null
      };
      if (global.PolyglotUserVault && typeof global.PolyglotUserVault.promotePhraseToAtelier === 'function') {
        global.PolyglotUserVault.promotePhraseToAtelier(payload);
      }
      state.lastSaveNote = `Promoted "${vm.song.title || 'phrase'}" to Atelier 4-C Lab!`;
      if (global.PolyglotSyncBus && typeof global.PolyglotSyncBus.navigateApp === 'function' && global.PolyglotSyncBus.isEmbedded) {
        global.PolyglotSyncBus.navigateApp('polyglot_riff_studio_v3_1_atelier_edition.html', {
          registerId: payload.registerId,
          arena: payload.arenaId
        });
        return;
      }
      rerender();
    },
    setRemixLens(lensId) {
      if (LENS_CATALOG[lensId]) {
        state.remixLensId = lensId;
        state.remixDraftKey = '';
        rerender();
      }
    },
    updateRemixDraft(val) {
      state.remixDraftText = String(val || '');
    },
    saveRemixToDeck() {
      const ctx = state.lastCtx || {};
      const vm = resolveViewModel(ctx);
      const arenaId = ctx?.activeCard?.arena || ctx?.activeArenaMeta?.id || 'terrace';
      const editorEl = document.getElementById('stzRemixEditor');
      const cleanText = String((editorEl ? editorEl.value : state.remixDraftText) || '').trim();
      if (!cleanText) return;
      state.remixDraftText = cleanText;

      if (ctx.helpers?.saveCustomSpinOff) {
        ctx.helpers.saveCustomSpinOff(
          vm.song.uid || 'SONG',
          arenaId,
          'CHAMELEON',
          (vm.selectedUnit?.lines?.[0]?.text) || cleanText.split('\n')[0],
          cleanText
        );
      }
      const remixEntry = {
        id: `rem_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        songUid: vm.song.uid,
        stanzaId: vm.selectedUnit?.stanza_id,
        chunkId: vm.selectedChunk?.chunk_id || null,
        arenaId,
        registerId: vm.nativeReg,
        registerMode: state.remixRegisterMode,
        lensId: state.remixLensId,
        text: cleanText,
        createdAt: new Date().toISOString()
      };
      if (global.PolyglotUserVault && typeof global.PolyglotUserVault.saveLyricRemix === 'function') {
        global.PolyglotUserVault.saveLyricRemix(remixEntry);
      } else {
        try {
          const raw = global.localStorage ? global.localStorage.getItem(REMIX_STORAGE_KEY) : null;
          const list = raw ? JSON.parse(raw) : [];
          const safeList = Array.isArray(list) ? list : [];
          safeList.unshift(remixEntry);
          if (global.localStorage) {
            global.localStorage.setItem(REMIX_STORAGE_KEY, JSON.stringify(safeList.slice(0, 60)));
          }
        } catch (_) { }
      }

      state.lastSaveNote = `Saved ${arenaId.toUpperCase()} · ${state.remixLensId} remix`;
      if (ctx.helpers?.renderUnifiedStudio) {
        ctx.helpers.renderUnifiedStudio();
      } else {
        rerender();
      }
    },
    speakFromEl(el) {
      if (!el) return;
      this.speakText(el.getAttribute('data-speak-text') || '', el.getAttribute('data-speak-reg') || '');
    },
    speakText(text, regId) {
      if (state.lastCtx?.helpers?.speakLangText) {
        state.lastCtx.helpers.speakLangText(text, regId);
      }
    }
  };

  global.StanzaStudioEngine = engineApi;
})(window);
