"""Historical-matters RAG store.

Single persistent Chroma collection: `historical_matters`. Each document is a
short structured summary of a past matter (built from the row's structured
fields, since the seed corpus carries no free text). Metadata is the flat
scalars retrieval and the EV math need; the rich audit record lives in
data/matter_store.json (design split: §1.4).

Seed source: data/historical_matters.json. Only rows with closed=True are
embedded — open matters have unknown economics and are useless to EV.

Empty collection → raises EmptyMatterIndex (don't fabricate, §4).
"""
from __future__ import annotations

import hashlib
import json
import os
import struct
from pathlib import Path
from typing import Optional

import chromadb

from agent.state import Comparable

DATA_DIR = Path(__file__).resolve().parent.parent / "data"
CHROMA_DIR = str(DATA_DIR / "chroma")
HISTORICAL_PATH = DATA_DIR / "historical_matters.json"
COLLECTION = "historical_matters"
EMBED_DIM = 384


class EmptyMatterIndex(RuntimeError):
    """Chroma collection has no closed matters."""


_client_singleton: Optional[chromadb.api.ClientAPI] = None
_embedder_singleton = None
_embedder_kind: str = "unset"


def _get_client() -> chromadb.api.ClientAPI:
    global _client_singleton
    if _client_singleton is None:
        _client_singleton = chromadb.PersistentClient(path=CHROMA_DIR)
    return _client_singleton


# ── Embeddings ───────────────────────────────────────────────────────────────

def _hashing_embed(text: str, dim: int = EMBED_DIM) -> list[float]:
    """Deterministic fallback so the pipeline runs even without
    sentence-transformers. Quality is lower; for production-quality
    retrieval, install sentence-transformers."""
    vec = [0.0] * dim
    for tok in text.lower().split():
        h = hashlib.blake2b(tok.encode("utf-8"), digest_size=8).digest()
        bucket = struct.unpack("<Q", h)[0] % dim
        sign = 1.0 if (struct.unpack("<Q", h)[0] >> 63) & 0 == 0 else -1.0
        vec[bucket] += sign
    norm = sum(v * v for v in vec) ** 0.5
    if norm > 0:
        vec = [v / norm for v in vec]
    return vec


def _load_embedder():
    global _embedder_singleton, _embedder_kind
    if _embedder_singleton is not None:
        return _embedder_singleton
    try:
        from sentence_transformers import SentenceTransformer
        model_name = os.getenv("EMBEDDING_MODEL", "all-MiniLM-L6-v2")
        _embedder_singleton = SentenceTransformer(model_name)
        _embedder_kind = f"sentence-transformers:{model_name}"
    except Exception as e:  # noqa: BLE001
        _embedder_singleton = None
        _embedder_kind = f"hashing-fallback ({e!s})"
    return _embedder_singleton


def embedder_kind() -> str:
    _load_embedder()
    return _embedder_kind


def embed(texts: list[str]) -> list[list[float]]:
    model = _load_embedder()
    if model is None:
        return [_hashing_embed(t) for t in texts]
    # tolist() coerces numpy scalars → Python floats; Chroma rejects np.float32.
    return [v.tolist() for v in model.encode(texts, normalize_embeddings=True)]


# ── Document text synthesis ─────────────────────────────────────────────────

def _doc_text(row: dict) -> str:
    """Deterministic short description used as the embedded document. The
    seed historical_matters.json carries no free text; this synth string
    encodes the structured signal retrieval needs to cluster on."""
    return (
        f"{row['claim_type']} | practice_area={row['practice_area']} | "
        f"jurisdiction={row['jurisdiction']} | forum={row.get('forum', '')} | "
        f"fee_model={row.get('fee_model', '')}"
    )


# ── Collection helpers ──────────────────────────────────────────────────────

def get_collection():
    return _get_client().get_or_create_collection(COLLECTION)


def reset_collection() -> None:
    client = _get_client()
    try:
        client.delete_collection(COLLECTION)
    except Exception:
        pass


def upsert_matters(rows: list[dict]) -> int:
    """Upsert closed matters into Chroma. Open rows are skipped — they have
    no economics yet and would corrupt EV.

    Required keys per row: matter_id, claim_type, practice_area, jurisdiction,
    forum, closed, won, outcome_amount, cost_to_service, contingency_rate,
    fee_model. (incident_date / close_date are optional but recommended.)
    """
    closed = [r for r in rows if r.get("closed")]
    if not closed:
        return 0
    col = get_collection()
    ids = [r["matter_id"] for r in closed]
    docs = [_doc_text(r) for r in closed]
    metas = [{
        "practice_area": r["practice_area"],
        "claim_type": r["claim_type"],
        "jurisdiction": r["jurisdiction"],
        "forum": r.get("forum", ""),
        "fee_model": r.get("fee_model", ""),
        "closed": True,
        "won": bool(r["won"]),
        "outcome_amount": float(r["outcome_amount"]),
        "cost_to_service": float(r["cost_to_service"]),
        "contingency_rate": float(r["contingency_rate"]),
        "incident_date": r.get("incident_date", ""),
        "close_date": r.get("close_date", ""),
    } for r in closed]
    vecs = embed(docs)
    # Chroma's upsert has practical batch limits; chunk so seeding 5k rows
    # doesn't blow past the server-side max_batch_size.
    BATCH = 1000
    for i in range(0, len(ids), BATCH):
        col.upsert(
            ids=ids[i:i + BATCH],
            documents=docs[i:i + BATCH],
            embeddings=vecs[i:i + BATCH],
            metadatas=metas[i:i + BATCH],
        )
    return len(closed)


def load_historical_from_disk() -> list[dict]:
    if not HISTORICAL_PATH.exists():
        raise FileNotFoundError(
            f"Missing {HISTORICAL_PATH}. The historical corpus is required to seed retrieval."
        )
    return json.loads(HISTORICAL_PATH.read_text())


def seed_from_disk(reset: bool = False) -> int:
    if reset:
        reset_collection()
    return upsert_matters(load_historical_from_disk())


def count_closed() -> int:
    col = get_collection()
    try:
        return col.count()
    except Exception:
        return 0


def retrieve(fact_summary: str, k: int = 8) -> list[Comparable]:
    col = get_collection()
    if col.count() == 0:
        raise EmptyMatterIndex(
            "No matters in historical_matters collection. "
            "Run `python -m agent.cli seed` first."
        )
    qvec = embed([fact_summary])[0]
    res = col.query(
        query_embeddings=[qvec],
        n_results=k,
        where={"closed": True},
        include=["documents", "metadatas", "distances"],
    )
    out: list[Comparable] = []
    ids = res.get("ids", [[]])[0]
    docs = res.get("documents", [[]])[0]
    metas = res.get("metadatas", [[]])[0]
    dists = res.get("distances", [[]])[0]
    if not ids:
        raise EmptyMatterIndex(
            "Query returned zero closed matters. Reseed historical_matters."
        )
    for mid, doc, meta, dist in zip(ids, docs, metas, dists):
        sim = max(0.0, 1.0 - (float(dist) / 2.0))
        out.append(Comparable(
            matter_id=mid,
            summary=doc,
            practice_area=meta.get("practice_area", ""),
            claim_type=meta.get("claim_type", ""),
            jurisdiction=meta.get("jurisdiction", ""),
            forum=meta.get("forum") or None,
            won=bool(meta.get("won", False)),
            outcome_amount=float(meta.get("outcome_amount", 0.0)),
            cost_to_service=float(meta.get("cost_to_service", 0.0)),
            contingency_rate=float(meta.get("contingency_rate", 0.0)),
            fee_model=meta.get("fee_model") or None,
            similarity=round(sim, 4),
        ))
    return out


# ── Cohort-filtered retrieval (preferred when claim+juris are known) ────────

def retrieve_cohort(claim_type: str, jurisdiction: str,
                    fact_summary: str, k: int = 8) -> list[Comparable]:
    """Same as retrieve(), but filters to the (claim_type, jurisdiction) cohort
    first. Returns comparables most similar within-cohort; falls back to the
    open retrieve() if the cohort has fewer than k closed matters."""
    col = get_collection()
    if col.count() == 0:
        raise EmptyMatterIndex("No matters in historical_matters collection.")
    where = {"$and": [
        {"closed": True},
        {"claim_type": claim_type},
        {"jurisdiction": jurisdiction},
    ]}
    qvec = embed([fact_summary])[0]
    res = col.query(
        query_embeddings=[qvec],
        n_results=k,
        where=where,
        include=["documents", "metadatas", "distances"],
    )
    ids = res.get("ids", [[]])[0]
    if len(ids) < max(3, k // 2):
        # Cohort too thin to ground EV credibly; widen.
        return retrieve(fact_summary, k=k)
    out: list[Comparable] = []
    docs = res.get("documents", [[]])[0]
    metas = res.get("metadatas", [[]])[0]
    dists = res.get("distances", [[]])[0]
    for mid, doc, meta, dist in zip(ids, docs, metas, dists):
        sim = max(0.0, 1.0 - (float(dist) / 2.0))
        out.append(Comparable(
            matter_id=mid,
            summary=doc,
            practice_area=meta.get("practice_area", ""),
            claim_type=meta.get("claim_type", ""),
            jurisdiction=meta.get("jurisdiction", ""),
            forum=meta.get("forum") or None,
            won=bool(meta.get("won", False)),
            outcome_amount=float(meta.get("outcome_amount", 0.0)),
            cost_to_service=float(meta.get("cost_to_service", 0.0)),
            contingency_rate=float(meta.get("contingency_rate", 0.0)),
            fee_model=meta.get("fee_model") or None,
            similarity=round(sim, 4),
        ))
    return out
