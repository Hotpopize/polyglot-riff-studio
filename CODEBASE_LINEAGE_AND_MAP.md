# Polyglot Interpersonal Riff Studio — Codebase Lineage, Single Source of Truth (SSOT) & File Map (`v4.15`)

> [!IMPORTANT]
> **Read This First in Any Future Session**
> Because the project evolved rapidly across multiple iterations (`v1.0` → `v3.1` → `v4.2` → `v4.15`), this document defines the **exact lineage**, **Single Sources of Truth (SSOT)**, **derived vs. canonical files**, and **tech-debt boundaries**. The Hub consolidates **3 canonical interactive HTML views** alongside offline voice/mutation engines, zero-CDN `vendor/*` bundles, automated E2E proofs, and the **4-layer database backend**, with the 3 superseded views archived in [`legacy/`](legacy/) and lightweight root redirect stubs forwarding old bookmarks cleanly.

---

## 1. Version Lineage & Evolution Timeline

```mermaid
flowchart LR
    V1["v1.0: Zero-Corporate Lounge<br/>polyglot_riff_studio_v1_zero_corporate.html<br/>(5 Cultures × 8 Arenas • Static 4-C Cards)"]
    V2["v2.0: 5-Lang Register Switcher<br/>czech_register_switcher_widget.html<br/>(Boardroom FORMAL ↔ Regional INSIDER)"]
    V30["v3.0: Neo4j SRS Heatmap<br/>polyglot_riff_studio_v3_0_neo4j_srs_heatmap.html<br/>(D3 Force Graph + FSRS Edge Decay)"]
    V31["v3.1–v3.2: Full Atelier + 4-Layer DB<br/>polyglot_riff_studio_v3_1_atelier_edition.html<br/>+ backend/ (PostgreSQL 17 + Neo4j 5.26 + Ollama)"]
    V33["v3.3: Regional Anthems & IB Past Papers<br/>regional_lyric_flashcards.html<br/>+ polyglot_audio_rhythm_studio_v4_5.html<br/>(6 :Song Nodes + 35 :Vocab + 3D Carousel Dial)"]
    V34["v3.4–v4.1: Cloud & Cross-Tab Sync Bus<br/>index.html + polyglot_api_client.js + sw.js<br/>(GitHub Pages + PolyglotSyncBus + Offline Outbox)"]
    V42["v4.2: 3-Tab Consolidated Suite & Unified FSRS<br/>Atelier (+Focus Lounge) • Switcher • Anthems (+Beat Lab)<br/>+ legacy/ archive + root redirect stubs"]
    V415["v4.15: Android Chrome PWA & Phase 4A-4C<br/>YIN F0 + STT + Room Mutations + 60s Ambush<br/>+ Zero-CDN vendor/* + 125 E2E Checks"]

    V1 --> V2 --> V30 --> V31 --> V33 --> V34 --> V42 --> V415
```

| Era / Version | Primary Milestone | Canonical Files Introduced | Current Status |
| :--- | :--- | :--- | :--- |
| **`v1.0`** | Zero-Corporate 4-C Lounge (5 regional cultures, 8 social arenas, Spotlight Teleprompter) | [legacy/polyglot_riff_studio_v1_zero_corporate.html](file:///C:/Assets/PolyglotSales/legacy/polyglot_riff_studio_v1_zero_corporate.html) | **Archived in `legacy/`** — Focus Lounge Teleprompter merged into Atelier v3.1 (`?app=atelier&subview=lounge`) |
| **`v2.0`** | 5-Language Formal ↔ Regional Register Switcher (`CZ_STD ↔ CZ_OVA`, etc.) | [czech_register_switcher_widget.html](file:///C:/Assets/PolyglotSales/czech_register_switcher_widget.html) | **Active Tab 2** in Suite Hub (upgraded with IB `:Vocab` Explorer & 3D Carousel Dial) |
| **`v3.0`** | Neo4j Property Graph & FSRS Memory Decay Heatmap ($R(t) = (1 + \frac{t}{9 \cdot S})^{-1}$) | [legacy/polyglot_riff_studio_v3_0_neo4j_srs_heatmap.html](file:///C:/Assets/PolyglotSales/legacy/polyglot_riff_studio_v3_0_neo4j_srs_heatmap.html), [fsrs_edge_retrievability_engine.js](file:///C:/Assets/PolyglotSales/fsrs_edge_retrievability_engine.js) | **Archived in `legacy/`** — Force-Graph merged into Atelier v3.1 Mode 2 (`?app=atelier&subview=graph`) |
| **`v3.1–v3.2`** | Full Atelier Workbench + 4-Layer Backend (PostgreSQL 17 `pgvector`, Neo4j 5.26 `APOC`, FastAPI `:8765`, Ollama `gemma4:12b` & `bge-m3`) | [polyglot_riff_studio_v3_1_atelier_edition.html](file:///C:/Assets/PolyglotSales/polyglot_riff_studio_v3_1_atelier_edition.html), `backend/**`, `db/*.db.json` | **Active Tab 1 (Default Hub View)** + **Canonical Backend** |
| **`v3.3`** | 6 Regional & Global Song Anthems (`:Song`), 35 IB Past-Paper `:Vocab` nodes, `:FALSE_FRIEND_ALERT`, Tone.js Beat Engine, Shrunk 3D Rotating Carousel Dial (`~142px × 28px`) | [regional_lyric_flashcards.html](file:///C:/Assets/PolyglotSales/regional_lyric_flashcards.html), [legacy/polyglot_audio_rhythm_studio_v4_5.html](file:///C:/Assets/PolyglotSales/legacy/polyglot_audio_rhythm_studio_v4_5.html), [polyglot-srs-cypher-migration.cypher](file:///C:/Assets/PolyglotSales/polyglot-srs-cypher-migration.cypher) | **Active Tab 3** (`regional_lyric_flashcards.html`, with merged 16-step Beat Lab & Teleprompter); `v4_5` archived in `legacy/` |
| **`v3.4–v4.2`** | Mobile-Friendly 3-Tab Web Hub, Unified `PolyglotFSRS` (`polyglot_unified_fsrs_v42`), Cross-Tab `PolyglotSyncBus`, Offline Client Outbox, & GitHub Pages Static Cloud Hosting | [index.html](file:///C:/Assets/PolyglotSales/index.html), [polyglot_api_client.js](file:///C:/Assets/PolyglotSales/polyglot_api_client.js), [sw.js](file:///C:/Assets/PolyglotSales/sw.js), [manifest.webmanifest](file:///C:/Assets/PolyglotSales/manifest.webmanifest), [publish_github_pages.ps1](file:///C:/Assets/PolyglotSales/publish_github_pages.ps1) | **Canonical Entrypoint & Cloud Deployment** |
| **`v4.15` (Phases 3.5–4C)** | Android Chrome Ergonomics, Zero-CDN `vendor/*` Bundle, YIN F0 Sparklines + Optional STT, Room Mutations, 100% Idiom Risk, 20 Rotating Traps, `⚡ 3-Min Brief` & `🎯 60s Ambush`, Real-Time FSRS Decay, Monotonic Vault Merge | [voice_shadow_engine.js](file:///C:/Assets/PolyglotSales/voice_shadow_engine.js), [room_mutation_engine.js](file:///C:/Assets/PolyglotSales/room_mutation_engine.js), [stanza_studio_engine.js](file:///C:/Assets/PolyglotSales/stanza_studio_engine.js), [polyglot_m3.css](file:///C:/Assets/PolyglotSales/polyglot_m3.css), `vendor/*`, `tests/verify_*.mjs` | **Current Verified Production Release (`125/125` E2E checks)** |

---

## 2. Single Source of Truth (SSOT) Rules — Where to Edit What

> [!WARNING]
> **Golden Rule for Future Edits: Never Hand-Edit Derived Shards (`db/*.db.json`, `db/lyrics/*.lyrics.json`) or Backup Dumps (`backups/*`)**
> The 6 language/fabric files in `db/*.db.json` (`cz_ova.db.json`, `at_vie.db.json`, `ru_ala.db.json`, `en_yyc.db.json`, `es_sot.db.json`, `polyglot_fabric.db.json`) and the 6 per-song split lyric shards in `db/lyrics/*.lyrics.json` are **automatically generated** by [backend/services/sync_service.py](file:///C:/Assets/PolyglotSales/backend/services/sync_service.py) during `python -m backend.cli seed` or `python -m backend.cli export-shards`. Hand-editing derived shards will be overwritten on the next sync!

| If You Want To Add or Modify... | Canonical Source File(s) to Edit | Command to Propagate Across All 4 Layers & GitHub Pages |
| :--- | :--- | :--- |
| **Core 4-C Cards, Personas/Registers, Idioms, Bridges, Room States, or False Friends** | [backend/seed/corpus_data.py](file:///C:/Assets/PolyglotSales/backend/seed/corpus_data.py) and [backend/seed/arena_decks_8.py](file:///C:/Assets/PolyglotSales/backend/seed/arena_decks_8.py) | `.\.venv\Scripts\python.exe -m backend.cli seed --no-embed` |
| **IB Past-Paper `:Vocab`, `:FALSE_FRIEND_ALERT` Edges, or Regional `:Song` Metadata** | [backend/seed/ib_vocab_data.py](file:///C:/Assets/PolyglotSales/backend/seed/ib_vocab_data.py) | `.\.venv\Scripts\python.exe -m backend.cli seed --no-embed` |
| **Split Multi-Stanza Song Lyrics (1 line per verse line for clean Git diffs)** | [backend/seed/song_lyrics_data.py](file:///C:/Assets/PolyglotSales/backend/seed/song_lyrics_data.py) | `.\.venv\Scripts\python.exe -m backend.cli seed --no-embed` |
| **PostgreSQL Table Columns or Indexes** | [backend/db/postgres.py](file:///C:/Assets/PolyglotSales/backend/db/postgres.py) (`SCHEMA_VERSION` + DDL) | `.\.venv\Scripts\python.exe -m backend.cli seed --no-embed` |
| **Neo4j Uniqueness Constraints or Outbox Cypher Projection** | [backend/db/neo4j_client.py](file:///C:/Assets/PolyglotSales/backend/db/neo4j_client.py) and [backend/services/sync_service.py](file:///C:/Assets/PolyglotSales/backend/services/sync_service.py) | `.\.venv\Scripts\python.exe -m backend.cli sync --force` |
| **Browser API Calls, Offline Shard Fallback, Cross-Tab Culture Sync, or Mobile Touch/Swipe** | [polyglot_api_client.js](file:///C:/Assets/PolyglotSales/polyglot_api_client.js) (`window.PolyglotAPI`, `window.PolyglotSyncBus`, `window.PolyglotMobile`) | Refresh browser (or bump `CACHE_NAME` in [sw.js](file:///C:/Assets/PolyglotSales/sw.js)) |
| **Suite Navigation Bar, Mobile Bottom Dock, or LAN/Offline Sync Modal** | [index.html](file:///C:/Assets/PolyglotSales/index.html) | Refresh `index.html` or run `.\publish_github_pages.ps1` |

---

## 3. Complete Directory & File Map

### A. Root Entrypoints, PWA & Launch Scripts
| File | Role & Responsibility | Classification |
| :--- | :--- | :--- |
| [index.html](file:///C:/Assets/PolyglotSales/index.html) | **Master Suite Hub Launcher**: Top desktop tab bar, mobile bottom thumb dock (`<768px`), Culture Sheet, `⚡ 3-Min Brief` + `🎯 60s Ambush` runner, `10s Field Capture` sheet, & Mobile/Vault Sync modal. | **CANONICAL ENTRYPOINT** |
| [polyglot_api_client.js](file:///C:/Assets/PolyglotSales/polyglot_api_client.js) | **Unified Browser SDK**: Provides `window.PolyglotAPI`, `window.PolyglotFSRS` (wall-clock decay & split proof channels), `window.PolyglotUserVault` (monotonic merge & quota compaction), `window.PolyglotAudioStore` (IndexedDB), `window.PolyglotSyncBus`, & `window.PolyglotMobile`. | **CANONICAL SDK** |
| [voice_shadow_engine.js](file:///C:/Assets/PolyglotSales/voice_shadow_engine.js) | **Prosody & Lexical Proof Engine**: MediaRecorder capture, YIN CMNDF F0 estimator, pitch sparkline SVG, Café Noise (`-18 dB`) / `1.15×` TTS toggle, A/B playback, & optional Web Speech API lexical verification. | **CANONICAL ENGINE** |
| [room_mutation_engine.js](file:///C:/Assets/PolyglotSales/room_mutation_engine.js) | **Dynamic Mutation & Risk Engine**: Morphological/register mutations, 3-way paraphrase triads, 100% Idiom Social Risk Warmth Gates, 20-trap rotating False-Friend pool, & `buildAmbushDeck()`. | **CANONICAL ENGINE** |
| [stanza_studio_engine.js](file:///C:/Assets/PolyglotSales/stanza_studio_engine.js) | **Stanza-to-Street Engine**: Stanza Map, 2+2 Cross-Song Switch Drill, Street Remix, MP3 Cue timestamps, & Ear-First Matrix mode for Anthems. | **CANONICAL ENGINE** |
| [polyglot_m3.css](file:///C:/Assets/PolyglotSales/polyglot_m3.css) & `vendor/*` | **Offline M3 Design & Local Vendor Bundle**: M3 dark theme tokens + static compiled `polyglot_tailwind.css`, `alpine.min.js`, `d3.min.js`, `lucide.min.js`, `tone.min.js`. | **CANONICAL ASSETS** |
| [manifest.webmanifest](file:///C:/Assets/PolyglotSales/manifest.webmanifest) | Web App Manifest for standalone mobile/desktop browser installation. | **CANONICAL PWA** |
| [sw.js](file:///C:/Assets/PolyglotSales/sw.js) | Offline-first Service Worker (`polyglot-riff-studio-v4.15`) precaching all 29 active HTML, JS, CSS, vendor, and `db/` shard files. | **CANONICAL PWA** |
| [start_polyglot_stack.ps1](file:///C:/Assets/PolyglotSales/start_polyglot_stack.ps1) | 1-click local full-stack launcher (starts WSL2/Windows Docker Postgres `:5433` + Neo4j `:7687`, seeds DB, starts FastAPI on `0.0.0.0:8765`, and prints the Wi-Fi LAN URL). | **CANONICAL SCRIPT** |
| [launch_studio.cmd](file:///C:/Assets/PolyglotSales/launch_studio.cmd) | Double-click Windows wrapper that invokes `start_polyglot_stack.ps1`. | **CANONICAL SCRIPT** |
| [publish_github_pages.ps1](file:///C:/Assets/PolyglotSales/publish_github_pages.ps1) | Exports deterministic `db/*.db.json` shards, commits changes, and pushes to `origin/main` to trigger GitHub Pages deployment. | **CANONICAL SCRIPT** |
| [docker-compose.yml](file:///C:/Assets/PolyglotSales/docker-compose.yml) | Container definitions for `polyglot-neo4j` (`neo4j:5.26-community` + APOC on `:7474`/`:7687`) and `polyglot-postgres` (`pgvector/pgvector:pg17` on `:5433`). | **CANONICAL INFRA** |

---

### B. The 3 Canonical Interactive HTML Studio Views (Hosted Inside `index.html`)
All 3 core HTML views load [polyglot_api_client.js](file:///C:/Assets/PolyglotSales/polyglot_api_client.js), synchronize their active culture & arena via `window.PolyglotSyncBus`, and share FSRS grades via `window.PolyglotFSRS`:

| Tab # in `index.html` | File | Unique Capabilities | Notes & Merged Features |
| :---: | :--- | :--- | :--- |
| **Tab 1** (`★ Atelier`) | [polyglot_riff_studio_v3_1_atelier_edition.html](file:///C:/Assets/PolyglotSales/polyglot_riff_studio_v3_1_atelier_edition.html) | **Primary Full-Engine Workbench**: 8 Social Arenas, Live Ollama (`gemma4:12b`/`gemma3:4b`) Thought-to-Riff Stylizer, D3 Force-Graph, 6 Persona Lenses, 9×9 Lotus Matrix, Schema-Versioned State (`v4.2`), & **Merged Focus Lounge Teleprompter**. | Default Hub view; absorbs `Lounge v1.0` (`subview: 'lounge'`) and `SRS Map v3.0` (`subview: 'graph'`). |
| **Tab 2** (`⇄ Switcher`) | [czech_register_switcher_widget.html](file:///C:/Assets/PolyglotSales/czech_register_switcher_widget.html) | Side-by-side **Formal Executive (`*_STD`) ↔ Regional Insider (`*_OVA/VIE/ALA/YYC/SOT`)** register switcher across all 5 languages, acoustic pitch-drop cues, IB `:Vocab` & `:FALSE_FRIEND_ALERT` cards, and 3D Rotating Carousel Dial. | Filename says `czech_` for historical reasons (`v2.0`), but supports all 5 languages (`CS`, `DE`, `RU`, `EN`, `ES`). |
| **Tab 3** (`🎵 Anthems & Rhythm`) | [regional_lyric_flashcards.html](file:///C:/Assets/PolyglotSales/regional_lyric_flashcards.html) | 3D flip flashcards for all **6 Regional & Global Anthems** (*Nohavica*, *Falco*, *A-Studio*, *Loverboy*, *Camarón*, *The Weeknd*), 5-language lyric translations, 4-C code-switching pivot lines, **Merged 16-Step Tone.js Beat Lab**, **Fullscreen Teleprompter**, and unified FSRS grading. | Hydrates live FSRS edge stability via `PolyglotAPI`/`PolyglotFSRS`; absorbs `Rhythm v4.5` (`subview: 'rhythm'`). |
| **Retired Views** | `legacy/*.html` + root redirect stubs | `polyglot_riff_studio_v1_zero_corporate.html`, `polyglot_riff_studio_v3_0_neo4j_srs_heatmap.html`, `polyglot_audio_rhythm_studio_v4_5.html`. | Archived in `legacy/`; root files are lightweight redirect stubs into `index.html?app=...&subview=...`. |

---

### C. Python 4-Layer Backend (`backend/`)
| File | Role & Responsibility |
| :--- | :--- |
| [backend/config.py](file:///C:/Assets/PolyglotSales/backend/config.py) | Environment & port settings (`POSTGRES_HOST_PORT=5433`, `NEO4J_URI=bolt://127.0.0.1:7687`, `API_HOST=0.0.0.0`, `API_PORT=8765`, Ollama models). |
| [backend/cli.py](file:///C:/Assets/PolyglotSales/backend/cli.py) | Typer CLI (`python -m backend.cli {status,seed,sync,audit,backup,export-shards,scaffold,stylize}`). |
| [backend/sdk.py](file:///C:/Assets/PolyglotSales/backend/sdk.py) | High-level async Python SDK (`PolyglotAtelierSDK`) wrapping all backend services. |
| [backend/mcp_server.py](file:///C:/Assets/PolyglotSales/backend/mcp_server.py) | Model Context Protocol (MCP) server exposing Polyglot Riff Studio tools to external AI agents. |
| [backend/api/main.py](file:///C:/Assets/PolyglotSales/backend/api/main.py) | FastAPI application (`v3.6.0`) serving 27 REST endpoints (`/api/v1/*`) + guarded public static files. |
| [backend/db/postgres.py](file:///C:/Assets/PolyglotSales/backend/db/postgres.py) | AsyncPG connection pool + idempotent DDL (`SCHEMA_VERSION = "3.5.0"`) for all **19 PostgreSQL 17 tables** (`schema_meta`, `languages`, `arenas`, `registers`, `style_lenses`, `idioms`, `idiom_vibe_links`, `cards`, `lexical_scaffolds`, `false_friends`, `room_states`, `bridges`, `graph_edges`, `fsrs_review_events`, `staged_webhooks`, `vocab_items`, `vocab_false_friend_alerts`, `songs`, `song_lyric_tokens`). |
| [backend/db/neo4j_client.py](file:///C:/Assets/PolyglotSales/backend/db/neo4j_client.py) | Async Neo4j 5 Bolt driver + 12 uniqueness constraints (`:Language`, `:Arena`, `:Register`, `:Persona`, `:Card`, `:Idiom`, `:Vocab`, `:Song`, `:LyricToken`, `:State`, `:FalseFriend`, `:Bridge`) + 2 Card property indexes. |
| [backend/services/lyric_service.py](file:///C:/Assets/PolyglotSales/backend/services/lyric_service.py) | **Agent-Reach Lyric Fetcher & Frequency Indexer**: Fetches song pages via `agent-reach` / Jina Reader + canonical stanzas, tokenizes across 5 languages, scores cross-corpus frequency (`song_count`, `chorus_count`, `card_count`), and wires `:HAS_LYRIC_TOKEN`, `:REINFORCES_VOCAB`, `:REINFORCES_IDIOM`, and `:BOOSTS_CARD_FREQUENCY` edges. |
| [backend/seed/corpus_data.py](file:///C:/Assets/PolyglotSales/backend/seed/corpus_data.py) | **SSOT Seed 1**: 5 languages, 10 registers, 6 style lenses, 26 idioms, core terrace cards, bridges, room states, false friends, and staged webhooks. |
| [backend/seed/arena_decks_8.py](file:///C:/Assets/PolyglotSales/backend/seed/arena_decks_8.py) | **SSOT Seed 2**: Full 8-arena × 5-culture × 4-C conversational card decks (bringing total `:Card` count to `196`). |
| [backend/seed/ib_vocab_data.py](file:///C:/Assets/PolyglotSales/backend/seed/ib_vocab_data.py) | **SSOT Seed 3**: `35` IB Past-Paper & regional `:Vocab` items, `4` `:FALSE_FRIEND_ALERT` pairs, and `6` `:Song` Regional/Global Anthems metadata (lyrics joined dynamically via `attach_split_lyrics`). |
| [backend/seed/song_lyrics_data.py](file:///C:/Assets/PolyglotSales/backend/seed/song_lyrics_data.py) | **SSOT Seed 4 (Split Lyrics)**: 1-line-per-verse stanza arrays (`SONG_SPLIT_LYRICS`) & `attach_split_lyrics()` helper so multi-stanza song edits yield minimal Git diffs and low static bundle weight. |
| [backend/seed/run_seed.py](file:///C:/Assets/PolyglotSales/backend/seed/run_seed.py) | Idempotent seeding orchestrator (`seed_all()`) + `bge-m3` (`1024-d`) vector embedding backfill + outbox sync trigger. |
| [backend/services/sync_service.py](file:///C:/Assets/PolyglotSales/backend/services/sync_service.py) | **Core Data Integrity Engine**: Transactional outbox sync (`Postgres -> Neo4j`), orphan pruning, atomic `db/*.db.json` & `db/lyrics/*.lyrics.json` shard writer, 11-point cross-store `audit_data_integrity()`, and SHA-256 `create_backup_snapshot()`. |
| [backend/services/fsrs_service.py](file:///C:/Assets/PolyglotSales/backend/services/fsrs_service.py) | FSRS v4.5 memory decay math ($R(t) = (1 + \frac{t}{9 \cdot S})^{-1}$) and edge transition grading. |
| [backend/services/converse_service.py](file:///C:/Assets/PolyglotSales/backend/services/converse_service.py) | Live Ollama (`gemma4:12b` / `gemma3:4b`) stylizer, semantic `pgvector` retrieval, and ACID card/idiom commit pipeline. |
| [backend/services/bridge_service.py](file:///C:/Assets/PolyglotSales/backend/services/bridge_service.py) | Cross-language pathfinding (`find_bridge_path`), trilingual lexical scaffolding, and Register Switcher deck assembly. |
| [backend/validators/graph_rules.py](file:///C:/Assets/PolyglotSales/backend/validators/graph_rules.py) | Pre-commit validator enforcing the 4-C structure, Myers-Scotton Matrix Language Frame (MLF), and FSRS parameter bounds. |

---

### D. Derived Offline JSON Shards (`db/`) & Cypher Reference Scripts
| File | Status & Lineage |
| :--- | :--- |
| `db/{cz_ova,at_vie,ru_ala,en_yyc,es_sot}.db.json` & `db/polyglot_fabric.db.json` | **DERIVED ARTIFACTS (Tracked in Git for GitHub Pages)**: Auto-generated by `sync_service.py` with lightweight `lyric_shard` pointers (heavy lyric arrays stripped). Never edit manually; run `python -m backend.cli export-shards` or `seed --no-embed`. |
| `db/lyrics/song_*.lyrics.json` (6 per-song shards) | **DERIVED SPLIT LYRIC SHARDS (Tracked in Git)**: Compact line-oriented per-song `stanzas_lines` & `:LyricToken` shards lazy-loaded via `PolyglotAPI.fetchSongFrequency()` (precached in `sw.js v4.15`). Never edit manually. |
| [polyglot-srs-cypher-migration.cypher](file:///C:/Assets/PolyglotSales/polyglot-srs-cypher-migration.cypher) | **Canonical Standalone Cypher Script**: Self-contained Neo4j Browser / AuraDB script for users running Neo4j without Python/Postgres (precached in `sw.js`). |
| [fsrs_edge_retrievability_engine.js](file:///C:/Assets/PolyglotSales/fsrs_edge_retrievability_engine.js) | **Atelier Math Reference Helper**: Companion FSRS math helper referenced by Atelier (`v3.1`). |
| [tests/verify_merged_suite_e2e.mjs](file:///C:/Assets/PolyglotSales/tests/verify_merged_suite_e2e.mjs), [verify_limits_and_longevity_e2e.mjs](file:///C:/Assets/PolyglotSales/tests/verify_limits_and_longevity_e2e.mjs), [verify_lotus_9x9_e2e.mjs](file:///C:/Assets/PolyglotSales/tests/verify_lotus_9x9_e2e.mjs) | **Automated Browser E2E Suites**: Headless Chrome CDP verification (`58` + `8` + `59` = `125` checks across merged UI/Phase 4, longevity/DSP/airplane-mode stress, and 9×9 Lotus parity). |

---

## 4. Tech Debt Inventory & Guardrails for Future Work

1. **Embedded Fallback Data in HTML Files vs. `db/*.db.json` Shards**:
   * *Context*: The 3 core HTML studio files contain built-in JavaScript fallback constants (`DEFAULT_STATE`, `OFFLINE_DECKS`, `ANTHEMS`, `PERSONAS`) for standalone `file://` opens, hydrating live data via `PolyglotAPI`.
   * *Guardrail*: Always add new cards, vocab, or songs to `backend/seed/*.py` and run `python -m backend.cli seed --no-embed` so PostgreSQL, Neo4j, and `db/*.db.json` stay 100% aligned (`audit` check `ok: true`).
2. **Persona Key Casing (`CZ_OVA` vs. `cz_ova` vs. `cs`)**:
   * *Context*: `v1.0` (`polyglot_riff_studio_v1_zero_corporate.html`) used lowercase keys (`cz_ova`), `v2.0` (`czech_register_switcher_widget.html`) used ISO 639-1 codes (`cs`, `de`, `ru`, `en`, `es`), and `v3.0+` standardized on uppercase register IDs (`CZ_OVA`, `AT_VIE`, `RU_ALA`, `EN_YYC`, `ES_SOT`).
   * *Guardrail*: Always use `window.PolyglotSyncBus.normalizeCulture(input)` in [polyglot_api_client.js](file:///C:/Assets/PolyglotSales/polyglot_api_client.js), which translates between all three representations (`registerId`, `lowerKey`, `langCode`) automatically.
3. **Pre-Commit Verification Command**:
   * Before pushing any change, run all 3 E2E suites (and `backend.cli audit` when Postgres/Neo4j are active):
     ```powershell
     node .\tests\verify_merged_suite_e2e.mjs
     node .\tests\verify_limits_and_longevity_e2e.mjs
     node .\tests\verify_lotus_9x9_e2e.mjs
     ```

