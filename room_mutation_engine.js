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
    'tiene duende': { scope: 'Andaluz / Cultural praise', warmthGate: 'Cold or warm safe', riskLevel: 'low', caution: 'High-class compliment when anchored to concrete craft.' },
    'klobouk dolů': { scope: 'Pan-Czech respectful praise', warmthGate: 'Cold or warm safe', riskLevel: 'low', caution: 'Classic "hats off" respect—pairs best with a concrete detail so it feels earned.' },
    'na první dobrou': { scope: 'Czech studio & engineering slang', warmthGate: 'Peer rapport', riskLevel: 'medium', caution: 'Literally "on the first take"; great with builders, swap to "napoprvé" in formal slides.' },
    'dát váhání fajront': { scope: 'Ostrava / Moravian playful push', warmthGate: 'Warm peers / late stage', riskLevel: 'medium', caution: 'Playful closer ("clock out hesitation"); keep a light grin so it stays collaborative.' },
    'mimo mapu': { scope: 'Pan-Czech informal candor', warmthGate: 'Peer rapport', riskLevel: 'low', caution: 'Means unscripted / off-radar; pair with concrete next proof.' },
    'sedcard / kompozitka': { scope: 'Czech modeling & production', warmthGate: 'Industry peers', riskLevel: 'low', caution: 'Composite card jargon—signals genuine backstage literacy in editorial rooms.' },
    'zákulisní šichta': { scope: 'Moravian-Silesian backstage grit', warmthGate: 'Peer rapport', riskLevel: 'medium', caution: 'Honors unglamorous behind-the-scenes labor; reserve "šichta" for builders, not aloof hosts.' },
    'plnou parou do chukkeru': { scope: 'Polo / Czech arena metaphor', warmthGate: 'Sports / peer banter', riskLevel: 'medium', caution: 'Matches polo chukker urgency; use standard "naplno" outside equestrian/sport circles.' },
    'mezi čtyřma očima': { scope: 'Pan-Czech executive candor', warmthGate: 'Cold or warm safe', riskLevel: 'low', caution: 'Literally "between four eyes" (1-on-1); standard, respectful signal for direct privacy.' },
    'odložit smoking / kravaty': { scope: 'Gala-to-peer pivot', warmthGate: 'Warming the room', riskLevel: 'low', caution: 'Signals dropping stiff etiquette; follow immediately with real technical substance.' },
    'úžasný / čerstvý / hodina': { scope: 'RU↔CZ False-Friend shield', warmthGate: 'Awareness cue', riskLevel: 'high', caution: 'High Russian interference danger: úžasný=amazing (≠ ужасный), čerstvý=fresh (≠ чёрствый), hodina=hour (≠ година).' },
    'šichta → fajront': { scope: 'Ostrava DE loanword pair', warmthGate: 'Peer engineering rapport', riskLevel: 'medium', caution: 'Schicht→Feierabend industrial Czech; resonates strongly in Ostrava/Moravia, casual elsewhere.' },
    'bez zbytečných cirkusů': { scope: 'Informal Czech anti-fluff', warmthGate: 'Peer candor', riskLevel: 'medium', caution: 'Aim strictly at generic vendor theater ("cirkus"), never at the buyer’s process.' },
    'zaměřit se na': { scope: 'Standard Czech B2B (DE cognate)', warmthGate: 'Cold or warm safe', riskLevel: 'low', caution: 'Clean formal B2B verb mirroring DE "sich konzentrieren auf".' },
    'an der Garderobe abgeben': { scope: 'Vienna / DACH witty icebreaker', warmthGate: 'Warm irony / salons', riskLevel: 'medium', caution: 'Invites checking caution at the coat check; deliver dryly without pushing too hard.' },
    'schwer in Ordnung': { scope: 'Austrian colloquial praise', warmthGate: 'Warm peer rapport', riskLevel: 'low', caution: 'Means genuinely great ("top-notch"), never "hard/heavy"; natural across Austria.' },
    'Melange & Marmortisch': { scope: 'Viennese Kaffeehaus register', warmthGate: 'Culture/cafe framing', riskLevel: 'low', caution: 'Sets an unhurried Vienna coffeehouse cadence—never rush straight into a hard pitch.' },
    'Maschinenraum-Klartext': { scope: 'DACH engineering candor', warmthGate: 'Technical leaders', riskLevel: 'low', caution: 'Plain engine-room talk; crisp and respected by VPs of Engineering.' },
    'kein großes Tam-Tam': { scope: 'Informal DACH understatement', warmthGate: 'Peer rapport', riskLevel: 'low', caution: 'Means "no big fanfare"; pair with measurable facts right after.' },
    'Substanz vor Show': { scope: 'Formal DACH B2B principle', warmthGate: 'Cold or warm safe', riskLevel: 'low', caution: 'Boardroom-safe shorthand for engineering substance over slide theater.' },
    'сделали по красоте': { scope: 'Almaty / CIS warm admiration', warmthGate: 'Warm peers / creative hospitality', riskLevel: 'medium', caution: 'Expresses heartfelt craft appreciation; swap to "сделали на уровне" in stiff legal rooms.' },
    'горный беркут в золотой клетке': { scope: 'Kazakh-Russian vivid challenge', warmthGate: 'Established peer rapport', riskLevel: 'high', caution: 'Poetic nudge ("mountain golden eagle in a gilded cage"); test warmth first so the challenge lands cleanly.' },
    'по душам / дастархан': { scope: 'Almaty hospitality register', warmthGate: 'High-trust peer / dinner', riskLevel: 'medium', caution: 'Signals sincere, unhurried hospitality ("heart-to-heart / shared table"); do not treat it superficially.' },
    'без лишних понтов': { scope: 'Almaty / CIS anti-hype candor', warmthGate: 'Peer rapport', riskLevel: 'medium', caution: 'Appreciates grounded modesty without flexing; too informal for conservative ministries.' },
    'с полуслова': { scope: 'Pan-Russian affinity cue', warmthGate: 'Cold or warm safe', riskLevel: 'low', caution: 'Clean, flattering phrase for instant mutual understanding ("on the same wavelength").' },
    'запас прочности': { scope: 'Standard Russian B2B engineering', warmthGate: 'Cold or warm safe', riskLevel: 'low', caution: 'Literally "safety margin / headroom"; boardroom-ready and credible.' },
    '69 Mustang collecting dust': { scope: 'Foothills / automotive challenge', warmthGate: 'Peer rapport', riskLevel: 'medium', caution: 'Punches up at under-used capability; pair immediately with an inviting next step.' },
    'where the rubber meets the gravel': { scope: 'Western / Foothills idiom', warmthGate: 'Cold or warm safe', riskLevel: 'low', caution: 'Calgary spin on "rubber meets the road"—earthy, decisive, B2B-friendly.' },
    'signal-to-noise': { scope: 'Formal tech / exec shorthand', warmthGate: 'Cold or warm safe', riskLevel: 'low', caution: 'Boardroom-safe engineering clarity cue.' },
    'mirar los toros desde la barrera': { scope: 'Pan-Spanish vivid idiom', warmthGate: 'Peer challenge', riskLevel: 'medium', caution: 'Means spectating safely from the sidelines; soften with a collaborative plural ("no nos quedemos...") if early.' },
    'tener buena muñeca': { scope: 'Spanish poise / craft praise', warmthGate: 'Peer or cold safe', riskLevel: 'low', caution: 'Compliments deft handling under speed ("good wrist"); natural in equestrian and sales rooms.' },
    'ir al grano con arte': { scope: 'Andaluz direct-yet-graceful', warmthGate: 'Warm peer / Sotogrande', riskLevel: 'low', caution: 'Balances Southern charm with zero time-wasting.' },
    'cartas sobre la mesa': { scope: 'Standard Spanish B2B candor', warmthGate: 'Cold or warm safe', riskLevel: 'low', caution: 'Clean, direct "cards on the table" boardroom frame.' }
  };

  const FALSE_FRIEND_TRAP_POOLS = {
    CZ_OVA: [
      {
        prompt: 'Pozor, tahle data nejsou čerstvá — musíme se zaměřit na fakta.',
        question: 'What did the speaker just warn you about?',
        correctIdx: 0,
        options: [
          'Careful, this data is not fresh (recent) — focus on facts.',
          'Disgrace, this data is stale bread — remember the facts.'
        ],
        explanation: 'CZ "pozor" = attention/careful (≠ RU позор = shame); CZ "čerstvá" = fresh/recent (≠ RU чёрствый = stale); "zaměřit se na" mirrors DE "sich konzentrieren auf".'
      },
      {
        prompt: 'Ten návrh vypadá úžasně čistě, ale tenhle zádrhel mi připadá trochu divný.',
        question: 'How is the Czech CTO reading the proposal?',
        correctIdx: 1,
        options: [
          'Horribly sloppy, and the quirk looks wildly inspiring.',
          'Amazingly clean overall, though that snag feels a bit strange.'
        ],
        explanation: 'CZ "úžasný" = amazing/wonderful (≠ RU ужасный = terrible); CZ "divný" = weird/strange (≠ RU дивный = marvelous).'
      },
      {
        prompt: 'Dáme tomu hodinu po práci, bo před fajrontem nikdo nemá klid.',
        question: 'When does the Ostrava host want to review details?',
        correctIdx: 0,
        options: [
          'Take an hour after shift, because nobody has calm before quitting time.',
          'Wait a full year after work, maybe nobody owns the key.'
        ],
        explanation: 'CZ "hodina" = one hour (≠ RU година = year/era); Ostrava "bo" = because (protože); "fajront" = quitting time (DE Feierabend).'
      },
      {
        prompt: 'Nebudeme z toho dělat voňavou show — řekni mi na rovinu, kde to drhne.',
        question: 'What is the Czech buyer asking you for?',
        correctIdx: 1,
        options: [
          'Keep the perfumed presentation polished and smell-checked.',
          'Skip the shiny fluff and tell me straight where friction sits.'
        ],
        explanation: 'CZ "voňavý" = fragrant (≠ RU вонючий = stinky); "na rovinu" = candidly / straight without posturing.'
      }
    ],
    AT_VIE: [
      {
        prompt: 'Das schaut auf den ersten Blick schwer in Ordnung aus, aber da steckt eine nette Pflanzerei drin.',
        question: 'What is the Viennese speaker actually signaling?',
        correctIdx: 1,
        options: [
          'Looks terribly difficult and disorganized, with botany problems inside.',
          'Looks genuinely solid at first glance, yet there is playful teasing/bluff inside.'
        ],
        explanation: 'In Vienna, "schwer in Ordnung" = totally great (intensifier, not "heavy"), and "Pflanzerei" = playful leg-pulling.'
      },
      {
        prompt: 'Des geht si locker aus, wenn wir das ohne großes Brimborium direkt angehen.',
        question: 'What did the Viennese host just confirm?',
        correctIdx: 0,
        options: [
          'It will easily work out / fit in time if we tackle it without fuss.',
          'It is walking out the door unless we run a grand ceremony.'
        ],
        explanation: 'AT "sich ausgehen" = to work out / have enough time/margin; "Brimborium" = unnecessary theatrical fuss.'
      },
      {
        prompt: 'Aktuell haben wir genau dort ein paar Brösel — lass uns die Substanz prüfen.',
        question: 'What is happening right now in that stack?',
        correctIdx: 1,
        options: [
          'Actually we bake clean breadcrumbs there next quarter.',
          'Currently (right now) we have minor headaches/friction right there — let us check substance.'
        ],
        explanation: 'DE "aktuell" = currently (false friend to EN "actually"); AT "Brösel" = trouble / friction.'
      },
      {
        prompt: 'Spar dir die G’schichtldruckerei und gib mir bitte fünf Minuten Klartext.',
        question: 'What pivot is the Viennese VP demanding?',
        correctIdx: 0,
        options: [
          'Drop the tall tales / spin and give five minutes of plain technical truth.',
          'Print out five more story brochures before our call.'
        ],
        explanation: 'AT "G’schichtldruckerei" = spinning excuses or tall stories; "Klartext" = blunt, honest clarity.'
      }
    ],
    RU_ALA: [
      {
        prompt: 'Не торопись с выводами, родной — давай посмотрим свежие цифры без лишних понтов.',
        question: 'What tone is the Almaty host setting?',
        correctIdx: 0,
        options: [
          'Warm peer closeness asking for real, uninflated numbers.',
          'Cold refusal to share metrics with outsiders.'
        ],
        explanation: '"Родной" + "без лишних понтов" invites warm directness without corporate posturing.'
      },
      {
        prompt: 'Ребята симпатичные, но давай проверим реальный запас прочности под нагрузкой.',
        question: 'What does the Almaty engineering lead want next?',
        correctIdx: 1,
        options: [
          'Send a sympathetic apology and cancel stress tests.',
          'The team is likable, yet we must verify real resilience/headroom under load.'
        ],
        explanation: 'RU "симпатичный" = likable/sharp (≠ EN "sympathetic"); "запас прочности" = engineering headroom / margin of safety.'
      },
      {
        prompt: 'Если с полуслова поймаем ритм — базару нет, сделаем по красоте.',
        question: 'What commitment is on the table here?',
        correctIdx: 0,
        options: [
          'If we click effortlessly, no hesitation — we will build it with real craft.',
          'If half the words fail at the market, we skip aesthetics.'
        ],
        explanation: '"С полуслова" = instant intuitive alignment; "базару нет" = settled/no doubt; "по красоте" = executed with pride and elegance.'
      },
      {
        prompt: 'Код аккуратный, и тема для нас сейчас максимально актуальная.',
        question: 'How did the Russian-speaking buyer rate both code and timing?',
        correctIdx: 1,
        options: [
          'Too cautious and actually low priority right now.',
          'Clean/tidy codebase and highly relevant/timely for us right now.'
        ],
        explanation: 'RU "аккуратный" = neat/careful (≠ EN "accurate"); "актуальный" = timely/relevant (≠ EN "actual").'
      }
    ],
    EN_YYC: [
      {
        prompt: 'They look sharp in the brochure, bud, but it’s mostly all hat and no cattle under the hood.',
        question: 'What does the Calgary peer mean?',
        correctIdx: 1,
        options: [
          'Well-funded ranching infrastructure with strong engineering.',
          'Big image/branding with weak execution underneath.'
        ],
        explanation: '"All hat and no cattle" = surface show without real substance behind it.'
      },
      {
        prompt: 'Skip the deck — show me where the rubber meets the gravel on peak Tuesday traffic.',
        question: 'What is the Foothills VP asking to see?',
        correctIdx: 0,
        options: [
          'Practical proof under messy real-world production load, not slides.',
          'Paving materials used on Calgary ranch access roads.'
        ],
        explanation: '"Where the rubber meets the gravel" is the Western/Calgary spin on proving performance in harsh reality.'
      },
      {
        prompt: 'You’ve got a 69 Mustang collecting dust here — let’s take it out before another quarter passes.',
        question: 'How is the speaker framing the delay?',
        correctIdx: 1,
        options: [
          'Your legacy servers are obsolete museum pieces.',
          'You have high-horsepower capability sitting idle — time to put it on the road.'
        ],
        explanation: 'In Alberta banter, a "69 Mustang collecting dust" reframes dormant talent/asset value into urgency without insulting the owner.'
      },
      {
        prompt: 'High signal-to-noise from your team — just give me the straight goods on rollout risk.',
        question: 'What does "the straight goods" mean here?',
        correctIdx: 0,
        options: [
          'Unvarnished truth and real operational tradeoffs.',
          'Standardized freight invoices from warehouse delivery.'
        ],
        explanation: 'Canadian/Foothills "straight goods" = blunt, honest facts with zero spin.'
      }
    ],
    ES_SOT: [
      {
        prompt: 'No te quedes mirando los toros desde la barrera — mójate con la jugada real.',
        question: 'What is the Andaluz peer challenging you to do?',
        correctIdx: 1,
        options: [
          'Stay behind the safety rail and avoid getting wet in the rain.',
          'Stop spectating safely from the sidelines and commit to the real move.'
        ],
        explanation: '"Mirar los toros desde la barrera" = spectating safely; "mojarse" = putting skin in the game.'
      },
      {
        prompt: 'Actualmente tenemos buena muñeca en pista, así que no nos vamos a embarazar por un detalle.',
        question: 'Watch the two Spanish false friends — what did they mean?',
        correctIdx: 0,
        options: [
          'Right now we have strong finesse in play, so we won’t feel awkward over one detail.',
          'Actually our wrist hurts, so we are worried about delivery delays.'
        ],
        explanation: 'ES "actualmente" = currently (≠ EN "actually"); "embarazar(se)" = to feel awkward/embarrassed or complicate (careful false friend!).'
      },
      {
        prompt: 'Para tener éxito hoy, vamos al grano con arte y cartas sobre la mesa.',
        question: 'Watch "éxito" — what outcome is being set?',
        correctIdx: 1,
        options: [
          'Find the quickest exit before putting cards away.',
          'To succeed cleanly today, let’s get straight to the point with grace and full candor.'
        ],
        explanation: 'ES "éxito" = success (≠ EN "exit" = salida); "ir al grano con arte" + "cartas sobre la mesa" pairs grace with candor.'
      },
      {
        prompt: 'No puedo soportar otra reunión vacía — dame la jugada concreta antes del café.',
        question: 'Watch "soportar" — how patient is the Sotogrande host?',
        correctIdx: 0,
        options: [
          'Cannot stand/tolerate another empty meeting — wants the real play fast.',
          'Offering full financial support for another long exploratory meeting.'
        ],
        explanation: 'ES "soportar" = to tolerate/put up with (≠ EN "to support" = apoyar).'
      }
    ]
  };

  const TRAP_CURSOR_KEY = 'polyglot_brief_trap_cursor_v1';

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

  function readTrapCursors() {
    try {
      const raw = global.localStorage ? global.localStorage.getItem(TRAP_CURSOR_KEY) : null;
      const parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch (_) {
      return {};
    }
  }

  function writeTrapCursors(map) {
    try {
      if (global.localStorage) global.localStorage.setItem(TRAP_CURSOR_KEY, JSON.stringify(map));
    } catch (_) {}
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
    getFalseFriendTrapPool(regId) {
      return FALSE_FRIEND_TRAP_POOLS[normReg(regId)] || FALSE_FRIEND_TRAP_POOLS.CZ_OVA;
    },
    getFalseFriendTrap(regId, idx = 0) {
      const pool = FALSE_FRIEND_TRAP_POOLS[normReg(regId)] || FALSE_FRIEND_TRAP_POOLS.CZ_OVA;
      const n = pool.length || 1;
      const i = Number.isFinite(Number(idx)) ? ((Math.floor(Number(idx)) % n) + n) % n : 0;
      return pool[i];
    },
    getNextFalseFriendTrap(regId, advance = true) {
      const reg = normReg(regId);
      const pool = FALSE_FRIEND_TRAP_POOLS[reg] || FALSE_FRIEND_TRAP_POOLS.CZ_OVA;
      const cursors = readTrapCursors();
      const prev = Number.isFinite(Number(cursors[reg])) ? Number(cursors[reg]) : -1;
      const index = advance ? (prev + 1) % pool.length : (prev >= 0 ? prev % pool.length : 0);
      if (advance) {
        cursors[reg] = index;
        writeTrapCursors(cursors);
      }
      return {
        trap: pool[index],
        index,
        total: pool.length
      };
    },
    buildAmbushDeck(count = 5, seed = null) {
      const regs = ['CZ_OVA', 'AT_VIE', 'RU_ALA', 'EN_YYC', 'ES_SOT'];
      const priorityMuts = ['upshift_recovery', 'female_exec', 'group_team', 'male_peer'];
      const total = Math.max(1, Math.min(10, Math.floor(Number(count) || 5)));

      let s = seed !== null && seed !== undefined && Number.isFinite(Number(seed))
        ? Math.abs(Math.floor(Number(seed))) + 1
        : null;
      const rand = () => {
        if (s === null) return Math.random();
        s = (s * 1664525 + 1013904223) % 4294967296;
        return s / 4294967296;
      };

      const order = regs.slice();
      for (let i = order.length - 1; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1));
        const tmp = order[i];
        order[i] = order[j];
        order[j] = tmp;
      }

      const rounds = [];
      for (let i = 0; i < total; i++) {
        const reg = order[i % order.length];
        const muts = MUTATIONS[reg] || MUTATIONS.CZ_OVA;
        const mutId = priorityMuts[(i + Math.floor(rand() * priorityMuts.length)) % priorityMuts.length];
        const chosen = muts.find(m => m.id === mutId) || muts[i % muts.length];
        rounds.push({
          id: `AMBUSH_${reg}_${chosen.id}`,
          regId: reg,
          mutId: chosen.id,
          label: chosen.label,
          targetReg: chosen.targetReg,
          rule: chosen.rule,
          cue: chosen.cue,
          text: chosen.text
        });
      }
      return rounds;
    }
  };
})(window);
