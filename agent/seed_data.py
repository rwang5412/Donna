"""Seed the four-store data layer for the intake pipeline.

The reference data is authored offline (you produce data/historical_matters.json,
data/firm_parties.json, data/sol_rules.json, data/matter_store.json). This
module is the one-shot CLI hook that loads those files into the Chroma
collection so retrieval works.

It does NOT regenerate the JSON files — they're the canonical source. If
you want to rebuild them, do it in a separate data-generation script.
"""
from __future__ import annotations

import json
from pathlib import Path

from agent import conflicts, rag

DATA_DIR = Path(__file__).resolve().parent.parent / "data"


def verify_reference_data() -> dict:
    """Check that the four reference files exist and report counts."""
    paths = {
        "historical_matters": rag.HISTORICAL_PATH,
        "firm_parties": conflicts.INDEX_PATH,
        "sol_rules": DATA_DIR / "sol_rules.json",
        "matter_store": DATA_DIR / "matter_store.json",
    }
    out = {}
    for name, p in paths.items():
        if not p.exists():
            out[name] = {"present": False, "path": str(p)}
            continue
        try:
            data = json.loads(p.read_text())
            out[name] = {
                "present": True,
                "path": str(p),
                "rows": len(data) if isinstance(data, list) else None,
            }
        except Exception as e:  # noqa: BLE001
            out[name] = {"present": True, "path": str(p), "error": str(e)}
    return out


def seed(reset: bool = True) -> dict:
    """Reload Chroma from data/historical_matters.json (closed rows only).
    firm_parties.json and sol_rules.json are read on demand by their modules —
    no seeding required for them."""
    n = rag.seed_from_disk(reset=reset)
    return {
        "embedder": rag.embedder_kind(),
        "chroma_closed_matters_indexed": n,
    }
