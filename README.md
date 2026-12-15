# Polyglot Interpersonal Riff Studio & Neo4j SRS Engine (`v4.15`)

**Live On-the-Go Web App (GitHub Pages):** [https://hotpopize.github.io/polyglot-riff-studio/](https://hotpopize.github.io/polyglot-riff-studio/)  
**Architecture & Lineage Map:** [CODEBASE_LINEAGE_AND_MAP.md](CODEBASE_LINEAGE_AND_MAP.md) • [architecture_and_flow_notes.md](architecture_and_flow_notes.md) • [quick_launch_prompts_and_commands.md](quick_launch_prompts_and_commands.md)

---

## Quick Start

### 1. On-the-Go / Android Chrome PWA (Zero External CDNs, 100% Offline)
Open **[https://hotpopize.github.io/polyglot-riff-studio/](https://hotpopize.github.io/polyglot-riff-studio/)** on phone, tablet, or desktop.
* Unified **3-Tab Suite Hub** (`★ Atelier`, `⇄ Switcher`, `🎵 Anthems`) with `>= 44px` mobile targets, persistent cross-tab iframes, `⚡ Brief`, `+Log` Field Capture, and `PolyglotSyncBus` / `PolyglotFSRS` (`polyglot_unified_fsrs_v42`).
* **Anti-Shallow-Confirmation & Longevity Engines**:
  * **Voice Shadow & YIN F0 + Optional STT** ([`voice_shadow_engine.js`](voice_shadow_engine.js)): WebAudio YIN pitch-drop detection (`F0` sparkline SVG), `A/B` self-replay, Café Noise (`-18 dB`) + `1.15×` speech rate toggles, and optional Web Speech API lexical check with offline degradation.
  * **Room Mutations, Social Risk & Trap Pool** ([`room_mutation_engine.js`](room_mutation_engine.js)): Morphological & register shifts (`female_exec`, `male_peer`, `group_team`, `upshift_recovery`), 3-way paraphrase triads, 100% Idol/Idiom Social Risk Warmth Gates, and a 20-trap rotating False-Friend pool.
  * **⚡ 3-Min Brief & 🎯 60s Cold-Start Ambush**: 5-step autopilot warmup (Ear → Mutation → Trap → Counteract Mic + Recent Room Freeze → Readiness Stamp) plus randomized cross-culture ambush under a `2.5s` initiation clock.
  * **Real-Time FSRS Decay & Monotonic Vault Sync** ([`polyglot_api_client.js`](polyglot_api_client.js)): Wall-clock FSRS decay (`R(t) = (1 + t/(9S))⁻¹`), non-destructive multi-device Vault export/import (`channels`, `proofTier`, `noiseVerified`, `f0DeltaSt`), and `QuotaExceededError` compaction.
* Hydrates from [`db/*.db.json`](db/) + [`db/lyrics/*.lyrics.json`](db/lyrics/) and local `vendor/*` assets via Service Worker ([`sw.js`](sw.js), `polyglot-riff-studio-v4.15`).

### 2. Automated E2E & Stress Verification (`125` Browser Checks)
```powershell
node .\tests\verify_merged_suite_e2e.mjs
node .\tests\verify_limits_and_longevity_e2e.mjs
node .\tests\verify_lotus_9x9_e2e.mjs
```

### 3. Full Local 4-Layer Stack (PostgreSQL 17 `pgvector` + Neo4j 5 `APOC` + FastAPI + Ollama)
```powershell
.\start_polyglot_stack.ps1
```
* **Local Suite Hub**: `http://127.0.0.1:8765/index.html`
* **Neo4j Browser**: `http://127.0.0.1:7474` (`neo4j` / `polyglot_atelier_dev`)

---

## Where Everything Lives
See **[CODEBASE_LINEAGE_AND_MAP.md](CODEBASE_LINEAGE_AND_MAP.md)** for the complete version lineage (`v1.0` → `v4.15`), Single Source of Truth (SSOT) editing rules, and file-by-file directory reference.

