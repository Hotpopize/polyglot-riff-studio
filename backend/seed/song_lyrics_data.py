from __future__ import annotations

from typing import Any

from backend.content_compiler import load_content_registry

# =============================================================================
# THIN LOADER SHIM BACKED BY DECLARATIVE YAML CONTENT SSOT (content/)
# Edit content/songs/*.yaml & content/edges/stanza_twins.yaml, then run:
#   .\.venv\Scripts\python.exe -m backend.cli build-data
# =============================================================================
_REGISTRY = load_content_registry()

SONG_SPLIT_LYRICS: dict[str, dict[str, Any]] = _REGISTRY["song_split_lyrics"]
SONG_STANZA_META: dict[str, dict[str, str]] = _REGISTRY["song_stanza_meta"]
STANZA_UNITS: dict[str, list[dict[str, Any]]] = _REGISTRY["stanza_units"]
STANZA_TWIN_EDGES: list[dict[str, Any]] = _REGISTRY["stanza_twin_edges"]


def _find_stanza_unit(song_uid: str, stanza_id: str) -> dict[str, Any] | None:
    for unit in STANZA_UNITS.get(song_uid, []):
        if unit.get("stanza_id") == stanza_id:
            return unit
    return None


def get_stanza_graph_for_song(song_uid: str) -> dict[str, Any]:
    """Return normalized stanza_schema_v=2 units and directional cross-song twin edges for a song."""
    units = STANZA_UNITS.get(song_uid, [])
    twins: list[dict[str, Any]] = []
    for edge in STANZA_TWIN_EDGES:
        if edge["from_song_uid"] == song_uid:
            src_stz = edge["from_stanza_id"]
            tgt_song = edge["to_song_uid"]
            tgt_stz = edge["to_stanza_id"]
            gate = edge["mlf_gate_fwd"]
        elif edge["to_song_uid"] == song_uid:
            src_stz = edge["to_stanza_id"]
            tgt_song = edge["from_song_uid"]
            tgt_stz = edge["from_stanza_id"]
            gate = edge["mlf_gate_rev"]
        else:
            continue

        tgt_meta = SONG_STANZA_META.get(tgt_song, {})
        tgt_unit = _find_stanza_unit(tgt_song, tgt_stz) or {}
        tgt_chunks = tgt_unit.get("extracted_chunks") or []
        first_chunk = tgt_chunks[0] if tgt_chunks else {}
        twins.append(
            {
                "edge_id": edge["edge_id"],
                "source_stanza_id": src_stz,
                "target_song_uid": tgt_song,
                "target_stanza_id": tgt_stz,
                "target_title": tgt_meta.get("title", tgt_song),
                "target_artist": tgt_meta.get("artist", ""),
                "target_register_id": tgt_meta.get("register_id", "EN_YYC"),
                "shared_frame": edge["shared_frame"],
                "bridge_note": edge["bridge_note"],
                "mlf_gate": gate,
                "target_preview_lines": [ln.get("text", "") for ln in (tgt_unit.get("lines") or [])[:3]],
                "target_spoken_std": first_chunk.get("spoken_std", ""),
                "target_spoken_local": first_chunk.get("spoken_local", ""),
            }
        )
    return {
        "stanza_schema_v": 2,
        "stanza_units": units,
        "stanza_twins": twins,
    }


def attach_split_lyrics(songs: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Derive per-line, per-stanza, and full_lyrics strings in memory from split SONG_SPLIT_LYRICS."""
    for s in songs:
        meta = SONG_SPLIT_LYRICS.get(s["uid"])
        if not meta:
            continue
        stanzas_lines: list[list[str]] = meta["stanzas"]
        lyric_stanzas = ["\n".join(lines) for lines in stanzas_lines]
        lyric_lines = [
            {
                "stanza": idx + 1,
                "line": l_idx + 1,
                "text": line_text,
                "is_chorus": idx == len(stanzas_lines) - 1,
            }
            for idx, lines in enumerate(stanzas_lines)
            for l_idx, line_text in enumerate(lines)
        ]
        graph = get_stanza_graph_for_song(s["uid"])
        s["source_url"] = meta["source_url"]
        s["reach_channel"] = meta["reach_channel"]
        s["stanzas_lines"] = stanzas_lines
        s["lyric_lines"] = lyric_lines
        s["lyric_stanzas"] = lyric_stanzas
        s["full_lyrics"] = "\n\n".join(lyric_stanzas)
        s["stanza_schema_v"] = graph["stanza_schema_v"]
        s["stanza_units"] = graph["stanza_units"]
        s["stanza_twins"] = graph["stanza_twins"]
    return songs
