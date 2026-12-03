from __future__ import annotations

import hashlib
import json
import os
import tempfile
from pathlib import Path
from typing import Any, Literal, Optional

import yaml
from pydantic import BaseModel, ConfigDict, Field

from backend.config import settings
from backend.db.postgres import SCHEMA_VERSION

DEFAULT_CONTENT_DIR = Path(__file__).resolve().parent.parent / "content"


class SpokenParallel(BaseModel):
    model_config = ConfigDict(extra="forbid")

    std: str
    local: str
    gate: str = ""


class MlfSwitchSpec(BaseModel):
    model_config = ConfigDict(extra="forbid")

    gate_token: str
    gate_rule: str
    after_clause: str = ""


class ExtractedChunk(BaseModel):
    model_config = ConfigDict(extra="forbid")

    chunk_id: str = Field(..., min_length=3)
    label: str
    spoken_std: str
    spoken_local: str
    register_delta: str = ""
    mlf_switch: MlfSwitchSpec
    spoken_parallels: dict[str, SpokenParallel] = Field(default_factory=dict)


class StanzaLine(BaseModel):
    model_config = ConfigDict(extra="forbid")

    line_no: int = Field(..., ge=1)
    text: str
    stress_cue: str = ""
    literal_en: str = ""
    working_meaning: str = ""
    grammar_tag: Optional[str] = None
    false_friend_shield: Optional[str] = None
    mlf_gate: Optional[str] = None


class StanzaUnit(BaseModel):
    model_config = ConfigDict(extra="forbid")

    stanza_id: str = Field(..., min_length=3)
    stanza_index: int = Field(..., ge=0)
    role: Literal["CHORUS", "VERSE", "BRIDGE", "HOOK"]
    pragmatic_frame: str
    frame_label: str
    lines: list[StanzaLine] = Field(..., min_length=1)
    extracted_chunks: list[ExtractedChunk] = Field(default_factory=list)


class SongContentFile(BaseModel):
    model_config = ConfigDict(extra="forbid")

    uid: str = Field(..., min_length=3)
    title: str
    artist: str = ""
    register_id: Literal["CZ_OVA", "AT_VIE", "RU_ALA", "EN_YYC", "ES_SOT"]
    source_url: str = ""
    reach_channel: str = "agent-reach+jina"
    stanzas: list[list[str]] = Field(..., min_length=1)
    stanza_units: list[StanzaUnit] = Field(default_factory=list)


class StanzaTwinEdge(BaseModel):
    model_config = ConfigDict(extra="forbid")

    edge_id: str = Field(..., min_length=3)
    from_song_uid: str
    from_stanza_id: str
    to_song_uid: str
    to_stanza_id: str
    shared_frame: str
    bridge_note: str
    mlf_gate_fwd: str
    mlf_gate_rev: str


class StanzaTwinsFile(BaseModel):
    model_config = ConfigDict(extra="forbid")

    stanza_twins: list[StanzaTwinEdge] = Field(default_factory=list)


def _atomic_write_utf8(target_path: Path, text: str) -> str:
    """Atomically write UTF-8 text via sibling temporary file + os.replace() and return SHA-256."""
    target_path.parent.mkdir(parents=True, exist_ok=True)
    payload = text.encode("utf-8")
    digest = hashlib.sha256(payload).hexdigest()
    fd, tmp_name = tempfile.mkstemp(
        dir=str(target_path.parent),
        prefix=f".{target_path.name}.",
        suffix=".tmp",
    )
    try:
        with os.fdopen(fd, "wb") as handle:
            handle.write(payload)
            handle.flush()
            os.fsync(handle.fileno())
        os.replace(tmp_name, target_path)
    except Exception:
        if os.path.exists(tmp_name):
            try:
                os.unlink(tmp_name)
            except OSError:
                pass
        raise
    return digest


def validate_content_tree(content_dir: Optional[Path] = None) -> dict[str, Any]:
    """Load, Pydantic-validate, and referentially check content/songs/*.yaml & content/edges/stanza_twins.yaml."""
    root = Path(content_dir) if content_dir else DEFAULT_CONTENT_DIR
    songs_dir = root / "songs"
    edges_path = root / "edges" / "stanza_twins.yaml"

    if not songs_dir.exists():
        raise ValueError(f"Content songs directory missing: {songs_dir}")

    song_files = sorted(songs_dir.glob("*.yaml"))
    if not song_files:
        raise ValueError(f"No song YAML files found in {songs_dir}")

    song_split_lyrics: dict[str, dict[str, Any]] = {}
    song_stanza_meta: dict[str, dict[str, str]] = {}
    stanza_units: dict[str, list[dict[str, Any]]] = {}
    stanza_owners: dict[str, str] = {}
    seen_chunks: set[str] = set()

    for song_path in song_files:
        raw = yaml.safe_load(song_path.read_text(encoding="utf-8")) or {}
        song = SongContentFile.model_validate(raw)
        if song.uid in song_split_lyrics:
            raise ValueError(f"Duplicate song uid '{song.uid}' in {song_path.name}")

        song_split_lyrics[song.uid] = {
            "source_url": song.source_url,
            "reach_channel": song.reach_channel,
            "stanzas": [list(st) for st in song.stanzas],
        }
        song_stanza_meta[song.uid] = {
            "title": song.title,
            "artist": song.artist,
            "register_id": song.register_id,
        }

        unit_dicts: list[dict[str, Any]] = []
        for unit in song.stanza_units:
            if unit.stanza_index >= len(song.stanzas):
                raise ValueError(
                    f"StanzaUnit '{unit.stanza_id}' in {song_path.name} has stanza_index={unit.stanza_index} "
                    f"out of bounds for {len(song.stanzas)} stanzas."
                )
            if unit.stanza_id in stanza_owners:
                raise ValueError(
                    f"Duplicate stanza_id '{unit.stanza_id}' across {stanza_owners[unit.stanza_id]} and {song.uid}"
                )
            stanza_owners[unit.stanza_id] = song.uid
            for chunk in unit.extracted_chunks:
                if chunk.chunk_id in seen_chunks:
                    raise ValueError(f"Duplicate chunk_id '{chunk.chunk_id}' in {song_path.name}")
                seen_chunks.add(chunk.chunk_id)
            unit_dicts.append(unit.model_dump())

        stanza_units[song.uid] = unit_dicts

    stanza_twin_edges: list[dict[str, Any]] = []
    if edges_path.exists():
        raw_edges = yaml.safe_load(edges_path.read_text(encoding="utf-8")) or {}
        twins_doc = StanzaTwinsFile.model_validate(raw_edges)
        seen_edges: set[str] = set()
        for edge in twins_doc.stanza_twins:
            if edge.edge_id in seen_edges:
                raise ValueError(f"Duplicate edge_id '{edge.edge_id}' in {edges_path.name}")
            seen_edges.add(edge.edge_id)

            if edge.from_song_uid not in song_split_lyrics:
                raise ValueError(f"Edge '{edge.edge_id}' references unknown from_song_uid '{edge.from_song_uid}'")
            if edge.to_song_uid not in song_split_lyrics:
                raise ValueError(f"Edge '{edge.edge_id}' references unknown to_song_uid '{edge.to_song_uid}'")
            if stanza_owners.get(edge.from_stanza_id) != edge.from_song_uid:
                raise ValueError(
                    f"Edge '{edge.edge_id}' from_stanza_id '{edge.from_stanza_id}' does not exist under '{edge.from_song_uid}'"
                )
            if stanza_owners.get(edge.to_stanza_id) != edge.to_song_uid:
                raise ValueError(
                    f"Edge '{edge.edge_id}' to_stanza_id '{edge.to_stanza_id}' does not exist under '{edge.to_song_uid}'"
                )
            stanza_twin_edges.append(edge.model_dump())

    return {
        "song_split_lyrics": song_split_lyrics,
        "song_stanza_meta": song_stanza_meta,
        "stanza_units": stanza_units,
        "stanza_twin_edges": stanza_twin_edges,
        "summary": {
            "song_count": len(song_split_lyrics),
            "stanza_unit_count": sum(len(v) for v in stanza_units.values()),
            "chunk_count": len(seen_chunks),
            "twin_edge_count": len(stanza_twin_edges),
        },
    }


_CONTENT_CACHE: Optional[dict[str, Any]] = None


def load_content_registry(force_reload: bool = False) -> dict[str, Any]:
    """Return cached validated content registry loaded from content/ YAML files."""
    global _CONTENT_CACHE
    if _CONTENT_CACHE is None or force_reload:
        _CONTENT_CACHE = validate_content_tree()
    return _CONTENT_CACHE


def write_db_manifest(db_dir: Optional[Path] = None) -> dict[str, Any]:
    """Compute SHA-256 digests and sizes across compiled db/*.json shards and write db/manifest.json."""
    target_dir = Path(db_dir) if db_dir else settings.db_json_dir
    files_map: dict[str, dict[str, Any]] = {}
    total_bytes = 0

    candidates = sorted(
        list(target_dir.glob("*.db.json")) + list((target_dir / "lyrics").glob("*.lyrics.json")),
        key=lambda p: str(p.relative_to(target_dir)).replace("\\", "/"),
    )
    for file_path in candidates:
        rel = str(file_path.relative_to(target_dir)).replace("\\", "/")
        raw = file_path.read_bytes()
        files_map[rel] = {
            "sha256": hashlib.sha256(raw).hexdigest(),
            "bytes": len(raw),
        }
        total_bytes += len(raw)

    registry = load_content_registry()
    manifest = {
        "schema_version": SCHEMA_VERSION,
        "stanza_schema_v": 2,
        "generated_from": "content/",
        "content_summary": registry["summary"],
        "file_count": len(files_map),
        "total_bytes": total_bytes,
        "files": files_map,
    }
    _atomic_write_utf8(
        target_dir / "manifest.json",
        json.dumps(manifest, ensure_ascii=False, indent=2) + "\n",
    )
    return manifest
