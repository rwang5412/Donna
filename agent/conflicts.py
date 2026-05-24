"""Deterministic conflict check against the firm party index.

Index file: data/firm_parties.json. Each entry minimally has `name` +
`relationship`; richer entries (per the data spec) may additionally have
`aliases`, `matter_id`, `active`. Inactive entries are ignored.

Match is normalized substring + content-token superset (strips entity
suffixes like 'Inc', 'Hospital', 'Systems' so 'Meridian Health Systems' in
the index matches 'Meridian Health' in the transcript). No embeddings,
no LLM — conflicts are legally load-bearing and must be auditable.
"""
from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Optional

DATA_DIR = Path(__file__).resolve().parent.parent / "data"
INDEX_PATH = DATA_DIR / "firm_parties.json"

_PUNCT_RE = re.compile(r"[^\w\s]")
_WS_RE = re.compile(r"\s+")
_ENTITY_SUFFIX_RE = re.compile(
    r"\b(inc|incorporated|llc|llp|lp|ltd|co|corp|corporation|company|"
    r"systems|system|health|hospital|center|group|partners|associates|"
    r"the)\b",
    re.IGNORECASE,
)


def _normalize(name: str) -> str:
    s = (name or "").lower()
    s = _PUNCT_RE.sub(" ", s)
    s = _WS_RE.sub(" ", s).strip()
    return s


def _content_tokens(name: str) -> set[str]:
    s = _normalize(name)
    s = _ENTITY_SUFFIX_RE.sub(" ", s)
    return {t for t in s.split() if len(t) >= 3}


def load_firm_index(path: Path = INDEX_PATH) -> list[dict]:
    if not path.exists():
        raise FileNotFoundError(
            f"Firm party index missing at {path}. Run `python -m agent.cli seed` first."
        )
    raw = json.loads(path.read_text())
    return [e for e in raw if e.get("active", True)]


def _index_names(entry: dict) -> list[str]:
    names = [entry["name"]]
    aliases = entry.get("aliases") or []
    if isinstance(aliases, str):
        # Allow comma-separated string aliases too
        aliases = [a.strip() for a in aliases.split(",") if a.strip()]
    names.extend(aliases)
    return names


def check(parties: list[str], adverse_parties: list[str],
          index: Optional[list[dict]] = None) -> Optional[dict]:
    """Return a match dict on hit, else None."""
    if index is None:
        index = load_firm_index()

    candidates = [p for p in (parties or []) + (adverse_parties or []) if p]
    if not candidates:
        return None

    for entry in index:
        for ent_name in _index_names(entry):
            ent_norm = _normalize(ent_name)
            if not ent_norm:
                continue
            ent_tokens = _content_tokens(ent_name)
            for cand in candidates:
                cand_norm = _normalize(cand)
                if not cand_norm:
                    continue
                if ent_norm in cand_norm or cand_norm in ent_norm:
                    return {
                        "incoming": cand,
                        "firm_party": entry["name"],
                        "relationship": entry.get("relationship", "unknown"),
                        "matter_id": entry.get("matter_id"),
                        "matched_on": "substring",
                    }
                cand_tokens = _content_tokens(cand)
                if ent_tokens and ent_tokens.issubset(cand_tokens):
                    return {
                        "incoming": cand,
                        "firm_party": entry["name"],
                        "relationship": entry.get("relationship", "unknown"),
                        "matter_id": entry.get("matter_id"),
                        "matched_on": "token_superset",
                    }
    return None
