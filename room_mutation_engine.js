/**
 * Polyglot Room Mutation, Paraphrase Triad & Social-Risk Engine (Phase 4B)
 * - Morphological & Register Up-Shift Mutations across all 5 cultures
 * - 3-Way Paraphrase Triads (Neutral Idiomatic / Regional Insider / Micro-Reaction)
 * - Pragmatic Social Risk & Caricature Calibration metadata
 * - In-Context False-Friend Speed Traps for the 3-Min Pre-Call Brief
 */
(function (global) {
  'use strict';

  const MUTATIONS = {
    CZ_OVA: [
      {
        id: 'female_exec',
        label: 'Female Exec',
        targetReg: 'CZ_STD',
        rule: '5th-Case Vocative (-o / -a→-o) + Vykání feminine past/conditional',
        text: 'Paní ředitelko, Kláro — navrhla jste pevný základ; podívejme se teď společně na úzké místo v praxi.',
        cue: 'Crisp first-syllable stress on Klá-ro; calm executive poise.'
      },
      {
        id: 'male_peer',
        label: 'Male Peer',
        targetReg: 'CZ_OVA',
        rule: '5th-Case Vocative (Petr → Petře) + Tykání peer drop',
        text: 'Petře, tady na rovinu bez kravaty — potřebujeme, aby ten motor čistě fachat začal hned.',
        cue: 'Forearms on table, short clipped vowels.'
      },
      {
        id: 'group_team',
        label: 'Team Plural',
        targetReg: 'CZ_STD',
        rule: 'Plural Vocative (-ové) + 1st-person plural imperative (-me)',
        text: 'Kolegové, podívejme se na čísla bez zbytečné prezentace, ať víme, kde ušetříme čas.',
        cue: 'Measured sweeping eye contact across the table.'
      },
      {
        id: 'upshift_recovery',
        label: '↑ Up-Shift Recovery',
        targetReg: 'CZ_STD',
        rule: 'Regional Tykání → Formal Vykání recovery after premature familiarity',
        text: 'Promiňte, paní ředitelko — zůstaňme věcní u vašich dat a architektury. Kde vidíte největší riziko?',
        cue: 'Half-step upright posture, zero defensiveness, respectful Vykání reset.'
      }
    ],
    AT_VIE: [
      {
        id: 'female_exec',
        label: 'Female Exec',
        targetReg: 'DE_STD',
        rule: 'DACH Formal Siezen + Title precision (Frau Direktorin)',
        text: 'Frau Direktorin, Ihre Architektur hat echte Substanz — lassen Sie uns direkt auf den Engpass schauen.',
        cue: 'Composed stillness, clean consonant endings.'
      },
      {
        id: 'male_peer',
        label: 'Male Peer',
        targetReg: 'AT_VIE',
        rule: 'Viennese Duzen + modal particle softener (eh / halt)',
        text: 'Schau, Lukas, das passt eh schwer in Ordnung — lassen wir das Hochglanz-Theater einfach weg.',
        cue: 'Crooked grin, waltz stretch on "schwer".'
      },
      {
        id: 'group_team',
        label: 'Team Plural',
        targetReg: 'DE_STD',
        rule: 'Plural address + pragmatic consensus framing',
        text: 'Meine Herrschaften, bleiben wir beim Kern: Welcher Punkt kostet Ihr Team heute am meisten Takt?',
        cue: 'Unhurried Kaffeehaus cadence.'
      },
      {
        id: 'upshift_recovery',
        label: '↑ Up-Shift Recovery',
        targetReg: 'DE_STD',
        rule: 'Wiener Schmäh → Hochdeutsch Siezen reset',
        text: 'Verzeihen Sie meinen lockeren Ton — bleiben wir ganz sachlich bei Ihren Zahlen und Rahmenbedingungen.',
        cue: 'Calm reset, drop irony completely, crisp Siezen.'
      }
    ],
    RU_ALA: [
      {
        id: 'female_exec',
        label: 'Female Exec',
        targetReg: 'RU_STD',
        rule: 'Formal Вы + Name & Patronymic executive respect',
        text: 'Елена Сергеевна, ваша команда выстроила сильный фундамент — давайте разберём ключевое узкое место.',
        cue: 'Calm chest-supported cadence, open palms.'
      },
      {
        id: 'male_peer',
        label: 'Male Peer',
        targetReg: 'RU_ALA',
        rule: 'Almaty warm Ты + kinship vocative (родной)',
        text: 'Слушай, родной, без лишних понтов — сделаем всё по красоте и сразу проверим в деле.',
        cue: 'Warm baritone resonance, unhurried smile.'
      },
      {
        id: 'group_team',
        label: 'Team Plural',
        targetReg: 'RU_STD',
        rule: 'Collective engineering Вы / Коллеги alignment',
        text: 'Коллеги, отложим общие слайды в сторону и посмотрим, какой узел сейчас держит релиз.',
        cue: 'Focused peer alignment, crisp verbs.'
      },
      {
        id: 'upshift_recovery',
        label: '↑ Up-Shift Recovery',
        targetReg: 'RU_STD',
        rule: 'Almaty Ты → Formal Executive Вы recovery',
        text: 'Прошу прощения за вольность, Елена Сергеевна — давайте строго по архитектуре и контрольным цифрам.',
        cue: 'Composed nod, warm but disciplined Вы reset.'
      }
    ],
    EN_YYC: [
      {
        id: 'female_exec',
        label: 'Female Exec',
        targetReg: 'EN_EXEC',
        rule: 'Boardroom Executive crisp declarative framing',
        text: 'Claire, your team’s unit economics are disciplined—let’s pinpoint the single bottleneck slowing throughput.',
        cue: 'Downward declarative pitch, zero filler.'
      },
      {
        id: 'male_peer',
        label: 'Male Peer',
        targetReg: 'EN_YYC',
        rule: 'Foothills peer warmth + unpretentious straight talk',
        text: 'Listen, bud—skip the slide-deck polish for a minute and show me what’s actually under the hood.',
        cue: 'Relaxed shoulders, accomplice half-smirk.'
      },
      {
        id: 'group_team',
        label: 'Team Plural',
        targetReg: 'EN_EXEC',
        rule: 'Collective operational check-in',
        text: 'Folks, let’s put the real numbers on the table and see where the pipeline is losing momentum.',
        cue: 'Measured tempo, direct eye contact.'
      },
      {
        id: 'upshift_recovery',
        label: '↑ Up-Shift Recovery',
        targetReg: 'EN_EXEC',
        rule: 'Casual Foothills → Boardroom precision reset',
        text: 'Fair point, Claire—let’s keep this strictly on the operational metrics and delivery timeline.',
        cue: 'Zero apology stiffness, crisp pivot back to facts.'
      }
    ],
    ES_SOT: [
      {
        id: 'female_exec',
        label: 'Female Exec',
        targetReg: 'ES_STD',
        rule: 'Peninsular Executive Usted + precision poise',
        text: 'Directora, su criterio técnico es impecable — vayamos al punto exacto donde el flujo pierde agilidad.',
        cue: 'Measured Peninsular cadence, steady posture.'
      },
      {
        id: 'male_peer',
        label: 'Male Peer',
        targetReg: 'ES_SOT',
        rule: 'Andaluz peer Tuteo + high-warmth candor',
        text: 'Oye, tío, cartas sobre la mesa — aquí sobra el escaparate y manda el pulso real.',
        cue: 'Expressive hand turn, sun-soaked pause.'
      },
      {
        id: 'group_team',
        label: 'Team Plural',
        targetReg: 'ES_STD',
        rule: 'Collective Equipo / Vosotros engineering alignment',
        text: 'Equipo, dejemos el guion cortés aparte y miremos qué cuello de botella os frena esta semana.',
        cue: 'Warm collaborative energy.'
      },
      {
        id: 'upshift_recovery',
        label: '↑ Up-Shift Recovery',
        targetReg: 'ES_STD',
        rule: 'Andaluz Tuteo → Formal Usted recovery',
        text: 'Disculpe el tuteo — mantengamos todo el rigor técnico sobre sus métricas y plazos de entrega.',
        cue: 'Graceful tilt of head, composed Usted recovery.'
      }
    ]
  };

  const TRIADS = {
    CZ_OVA: {
      COMPLIMENT: {
        neutral: 'Oceňuji, jak poctivě máte postavený základ — je za tím vidět reálná práce.',
        regional: 'Klobouk dolů, tady to drží na první dobrou — žádná navoněná bída.',
        micro: 'Čistá práce, fakt.',
        riskNote: 'Use "navoněná bída" only after verifying they dislike flashy competitors.'
      },
      CHAMELEON: {
        neutral: 'Pojďme mluvit věcně bez zbytečné omáčky kolem prezentací.',
        regional: 'Odložme kravaty, tady nemusíme hrát žádné divadlo.',
        micro: 'Tak jasně, bez řečí.',
        riskNote: 'Prefer "odložit kravaty" over "odložit smoking" outside gala/black-tie settings.'
      },
      COUNTERACT: {
        neutral: 'Chápu opatrnost, ale držet to ručně vás každý týden stojí cenný čas.',
        regional: 'Držet to při zdi je zbytečná šichta — bo ten motor musí fachat sám.',
        micro: 'To nedává smysl, hele.',
        riskNote: 'Drop pitch -4 ST on "šichta / smysl"; keep "fachat" for engines/systems.'
      },
      CURIOSITY: {
        neutral: 'Která část procesu vám teď bere nejvíc energie každý den?',
        regional: 'Kaj vás to teď brzdí nejvíc, když odložíme rukavice?',
        micro: 'Co vás pálí nejvíc?',
        riskNote: '"kaj" is heavy Silesian — swap to "kde" in Prague boardrooms.'
      }
    },
    AT_VIE: {
      COMPLIMENT: {
        neutral: 'Man merkt sofort, dass hier echte Substanz hinter dem Konzept steckt.',
        regional: 'Also ehrlich — das ist schwer in Ordnung, ganz ohne lautes Tam-Tam.',
        micro: 'Wirklich stark, chapeau.',
        riskNote: '"schwer in Ordnung" is safe across Austria; pause warmly before delivering.'
      },
      CHAMELEON: {
        neutral: 'Lassen wir die üblichen Floskeln weg und reden offen über die Praxis.',
        regional: 'Geben wir das steife Protokoll einfach an der Garderobe ab.',
        micro: 'Eh klar, nur kurz—',
        riskNote: 'Modal particles ("eh", "halt") soften directness effortlessly.'
      },
      COUNTERACT: {
        neutral: 'Zu viel Vorsicht kostet im entscheidenden Moment genau das Tempo, das zählt.',
        regional: 'Geh bitte, bleiben wir bei den Fakten — sonst wird das nur nette Pflanzerei.',
        micro: 'Na geh, wirklich nicht.',
        riskNote: 'Drop -3 ST calmly; "Pflanzerei" is teasing, never bitter.'
      },
      CURIOSITY: {
        neutral: 'Welcher konkrete Schritt würde Ihrem Team morgen am meisten Luft verschaffen?',
        regional: 'Was wäre der gescheiteste nächste Zug, wenn wir ehrlich sind?',
        micro: 'Wo klemmt es eigentlich?',
        riskNote: 'Keep tone lightly curious rather than interrogative.'
      }
    },
    RU_ALA: {
      COMPLIMENT: {
        neutral: 'Чувствуется сильная инженерная школа и редкое внимание к деталям.',
        regional: 'Сделали по красоте — сразу видна рука мастера без лишней показухи.',
        micro: 'Мощный уровень, честно.',
        riskNote: 'Save "по красоте" for warm rapport; use neutral form in cold legal/audit rooms.'
      },
      CHAMELEON: {
        neutral: 'Давайте перейдём сразу к делу без дежурных вступлений.',
        regional: 'Базару нет, родной — говорим открыто, как за своим столом.',
        micro: 'Ну по факту—',
        riskNote: 'Do NOT use "родной / базару нет" before mutual warmth is established.'
      },
      COUNTERACT: {
        neutral: 'Осторожность понятна, но ручная рутина незаметно съедает ваш запас прочности.',
        regional: 'Тормозить сейчас — это держать беркута в золотой клетке.',
        micro: 'Так вы сами себя тормозите.',
        riskNote: 'Slow down 20% and drop into chest resonance.'
      },
      CURIOSITY: {
        neutral: 'Какой узел сейчас требует от команды больше всего ручных усилий?',
        regional: 'Если убрать осторожность, куда рванём в первую очередь?',
        micro: 'Где сейчас главный стопор?',
        riskNote: 'Open-ended invitation works well at both formal and terrace tables.'
      }
    },
    EN_YYC: {
      COMPLIMENT: {
        neutral: 'The operational discipline behind what you’ve built really stands out.',
        regional: 'Zero fluff, bud—you’ve built an actual engine, not just a shiny hood.',
        micro: 'Legit solid work.',
        riskNote: 'Keep "bud" light and peer-level, never condescending.'
      },
      CHAMELEON: {
        neutral: 'Let’s skip the slide-deck script and look straight at the real bottleneck.',
        regional: 'Leave the corporate tie at the door—let’s talk where rubber meets gravel.',
        micro: 'Fair, real talk—',
        riskNote: 'Works best after nodding to their technical constraints.'
      },
      COUNTERACT: {
        neutral: 'Playing it safe on manual steps ends up costing more than fixing the root cause.',
        regional: 'Keeping this idle is like leaving a 69 Mustang parked under a tarp all summer.',
        micro: 'Why leave horsepower parked?',
        riskNote: 'Drop half an octave and pause 1.2s after the punchline.'
      },
      CURIOSITY: {
        neutral: 'Which part of the workflow would pay back the fastest if we automated it?',
        regional: 'If we kicked the garage doors open tonight, where would you aim first?',
        micro: 'What’s holding you back?',
        riskNote: 'Short direct questions beat multi-clause pitches.'
      }
    },
    ES_SOT: {
      COMPLIMENT: {
        neutral: 'Se nota enseguida el criterio técnico y la solidez detrás del proyecto.',
        regional: 'Esto tiene duende de verdad — buen corte por dentro, no solo escaparate.',
        micro: 'Qué buen pulso tenéis.',
        riskNote: 'Pair praise with one concrete detail so it never sounds flattering.'
      },
      CHAMELEON: {
        neutral: 'Hablemos con claridad práctica, dejando aparte el protocolo.',
        regional: 'Aquí sobra el postureo: cartas sobre la mesa y al grano.',
        micro: 'Claro, pero mira—',
        riskNote: 'Smile slightly on "postureo" to keep warmth high.'
      },
      COUNTERACT: {
        neutral: 'Esperar demasiado con procesos manuales frena justo cuando toca avanzar.',
        regional: '¡Anda ya! Quedarse quieto es mirar los toros desde la barrera.',
        micro: 'Ni hablar, eso frena.',
        riskNote: '"¡Ni de coña!" is strictly informal peer-only—use "¡Anda ya!" or neutral in exec rooms.'
      },
      CURIOSITY: {
        neutral: '¿Qué parte concreta del flujo priorizarían mejorar esta misma semana?',
        regional: 'Mójate conmigo: ¿cuál es la jugada que te pide el cuerpo ahora?',
        micro: '¿Y cuál es el siguiente paso?',
        riskNote: 'Pause 1.5s after asking so the other side fills the space.'
      }
    }
  };

  const IDIOM_RISK = {
    kaj: { scope: 'Silesia / Ostrava regional only', warmthGate: 'Warm peers only', riskLevel: 'high', caution: 'Sounds like regional caricature in Prague/Brno B2B; use standard "kde" outside Silesia.' },
    fachat: { scope: 'Moravian-Silesian & informal Czech', warmthGate: 'Warm engineering peers', riskLevel: 'medium', caution: 'For machines = runs smoothly; for humans = grinding hard ("makat/fachat").' },
    'šichta': { scope: 'Industrial / informal Czech', warmthGate: 'Peer rapport', riskLevel: 'low', caution: 'Natural metaphor for grueling manual work across Czechia.' },
    fajront: { scope: 'Colloquial Czech (DE loan)', warmthGate: 'Peer rapport', riskLevel: 'low', caution: 'Widely understood as "quitting time / wrap it up".' },
    bo: { scope: 'Ostrava / Silesia strictly', warmthGate: 'Ostrava insiders only', riskLevel: 'high', caution: 'Strictly means "because" (protože). Do NOT use in formal boardrooms.' },
    'odložit smoking': { scope: 'Theatrical / Gala salons', warmthGate: 'Black-tie / Opera context', riskLevel: 'medium', caution: 'Sounds over-dramatic in daily B2B; prefer "odložit kravaty" in tech rooms.' },
    'navoněná bída': { scope: 'Pan-Czech satirical idiom', warmthGate: 'Shared critique / warm', riskLevel: 'medium', caution: 'Sharp bite ("perfumed poverty")—aim at generic hype, never the host.' },
    Oida: { scope: 'Vienna / Austria colloquial', warmthGate: 'Close peers / Kaffeehaus', riskLevel: 'high', caution: 'Never open a formal DACH exec call with "Oida".' },
    "G’schichtldrucken": { scope: 'Viennese colloquial', warmthGate: 'Warm candor', riskLevel: 'medium', caution: 'Means spinning tall tales / BS; deliver with wry understatement.' },
    Pflanzerei: { scope: 'Viennese salon wit', warmthGate: 'Warm irony', riskLevel: 'low', caution: 'Playful teasing rather than hostile accusation.' },
    'родной': { scope: 'Almaty / CIS warm peer', warmthGate: 'Established rapport only', riskLevel: 'high', caution: 'Premature "родной" in cold corporate rooms feels overly familiar.' },
    'базару нет': { scope: 'Almaty / street-smart peer', warmthGate: 'High-trust informal', riskLevel: 'high', caution: 'Too street for formal legal/board calls; stick to "без вопросов / договорились".' },
    'all hat and no cattle': { scope: 'Western / Foothills English', warmthGate: 'Peer rapport', riskLevel: 'medium', caution: 'Aim at bloated vendor fluff, never at the client.' },
    'ni de coña': { scope: 'Informal Peninsular Spanish', warmthGate: 'Close peers only', riskLevel: 'high', caution: 'Vulgar-adjacent intensity; swap to "para nada" in boardrooms.' },
    'tiene duende': { scope: 'Andaluz / Cultural praise', warmthGate: 'Cold or warm safe', riskLevel: 'low', caution: 'High-class compliment when anchored to concrete craft.' }
  };

  const FALSE_FRIEND_TRAPS = {
    CZ_OVA: {
      prompt: 'Pozor, tahle data nejsou čerstvá — musíme se zaměřit na fakta.',
      question: 'What did the speaker just warn you about?',
      correctIdx: 0,
      options: [
        'Careful, this data is not fresh (recent) — focus on facts.',
        'Disgrace, this data is stale bread — remember the facts.'
      ],
      explanation: 'CZ "pozor" = attention/careful (≠ RU позор = shame); CZ "čerstvá" = fresh/recent (≠ RU чёрствый = stale); "zaměřit se na" mirrors DE "sich konzentrieren auf".'
    },
    AT_VIE: {
      prompt: 'Das schaut auf den ersten Blick schwer in Ordnung aus, aber da steckt eine nette Pflanzerei drin.',
      question: 'What is the Viennese speaker actually signaling?',
      correctIdx: 1,
      options: [
        'Looks terribly difficult and disorganized, with botany problems inside.',
        'Looks genuinely solid at first glance, yet there is playful teasing/bluff inside.'
      ],
      explanation: 'In Vienna, "schwer in Ordnung" = totally great (intensifier, not "heavy"), and "Pflanzerei" = playful leg-pulling.'
    },
    RU_ALA: {
      prompt: 'Не торопись с выводами, родной — давай посмотрим свежие цифры без лишних понтов.',
      question: 'What tone is the Almaty host setting?',
      correctIdx: 0,
      options: [
        'Warm peer closeness asking for real, uninflated numbers.',
        'Cold refusal to share metrics with outsiders.'
      ],
      explanation: '"Родной" + "без лишних понтов" invites warm directness without corporate posturing.'
    },
    EN_YYC: {
      prompt: 'They look sharp in the brochure, bud, but it’s mostly all hat and no cattle under the hood.',
      question: 'What does the Calgary peer mean?',
      correctIdx: 1,
      options: [
        'Well-funded ranching infrastructure with strong engineering.',
        'Big image/branding with weak execution underneath.'
      ],
      explanation: '"All hat and no cattle" = surface show without real substance behind it.'
    },
    ES_SOT: {
      prompt: 'No te quedes mirando los toros desde la barrera — mójate con la jugada real.',
      question: 'What is the Andaluz peer challenging you to do?',
      correctIdx: 1,
      options: [
        'Stay behind the safety rail and avoid getting wet in the rain.',
        'Stop spectating safely from the sidelines and commit to the real move.'
      ],
      explanation: '"Mirar los toros desde la barrera" = spectating safely; "mojarse" = putting skin in the game.'
    }
  };

  function normalizeIdiomKey(term) {
    return String(term || '')
      .trim()
      .toLowerCase()
      .replace(/[’‘]/g, "'");
  }

  const IDIOM_RISK_NORMALIZED = Object.create(null);
  Object.keys(IDIOM_RISK).forEach((k) => {
    IDIOM_RISK_NORMALIZED[normalizeIdiomKey(k)] = IDIOM_RISK[k];
  });

  function normReg(regId) {
    const raw = String(regId || 'CZ_OVA').trim().toUpperCase();
    if (MUTATIONS[raw]) return raw;
    if (raw.startsWith('CZ') || raw === 'CS') return 'CZ_OVA';
    if (raw.startsWith('AT') || raw.startsWith('DE')) return 'AT_VIE';
    if (raw.startsWith('RU') || raw === 'KZ') return 'RU_ALA';
    if (raw.startsWith('EN') || raw === 'CA' || raw === 'WEEKND') return 'EN_YYC';
    if (raw.startsWith('ES')) return 'ES_SOT';
    return 'CZ_OVA';
  }

  global.PolyglotMutations = {
    getMutations(regId) {
      return MUTATIONS[normReg(regId)] || MUTATIONS.CZ_OVA;
    },
    getTriad(regId, stage = 'COUNTERACT') {
      const reg = normReg(regId);
      const st = String(stage || 'COUNTERACT').trim().toUpperCase();
      return (TRIADS[reg] && TRIADS[reg][st]) || (TRIADS[reg] && TRIADS[reg].COUNTERACT) || TRIADS.CZ_OVA.COUNTERACT;
    },
    getIdiomRisk(term) {
      if (!term) return null;
      return IDIOM_RISK[term] || IDIOM_RISK[String(term).trim()] || IDIOM_RISK_NORMALIZED[normalizeIdiomKey(term)] || null;
    },
    getFalseFriendTrap(regId) {
      return FALSE_FRIEND_TRAPS[normReg(regId)] || FALSE_FRIEND_TRAPS.CZ_OVA;
    }
  };
})(window);
