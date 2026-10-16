"""Pluggable text embeddings.

The backend used to load sentence-transformers (and therefore PyTorch) in-process
to embed text. That works locally but needs ~400 MB of RAM, which overruns a
Render free web service (512 MB). This module moves embedding to a hosted,
OpenAI-compatible `/v1/embeddings` API so no ML framework is loaded at runtime.

Configure with environment variables (see .env.example):

    EMBEDDINGS_PROVIDER   "api" (default) or "local"
    EMBEDDINGS_BASE_URL   OpenAI-compatible base, default https://api.jina.ai/v1
    EMBEDDINGS_API_KEY    the provider key (Jina / OpenAI / DeepInfra / Together …)
    EMBEDDINGS_MODEL      model id, default jina-embeddings-v3

Any provider that implements POST {BASE_URL}/embeddings with
    {"model": ..., "input": [texts...]}  ->  {"data": [{"embedding": [...]}, ...]}
works unchanged. Examples:
    Jina     base https://api.jina.ai/v1          model jina-embeddings-v3
    OpenAI   base https://api.openai.com/v1        model text-embedding-3-small
    DeepInfra base https://api.deepinfra.com/v1/openai
                                                   model BAAI/bge-small-en-v1.5

`EMBEDDINGS_PROVIDER=local` falls back to sentence-transformers for offline dev
(only if it is installed — it is no longer a hard dependency).
"""
from __future__ import annotations

import os

import requests
from dotenv import load_dotenv

_BASE_DIR = os.path.dirname(os.path.abspath(__file__))
load_dotenv(os.path.join(_BASE_DIR, ".env"))
load_dotenv(os.path.join(_BASE_DIR, "..", ".env"))

PROVIDER = os.getenv("EMBEDDINGS_PROVIDER", "api").strip().lower()
BASE_URL = os.getenv("EMBEDDINGS_BASE_URL", "https://api.jina.ai/v1").rstrip("/")
API_KEY = os.getenv("EMBEDDINGS_API_KEY", "").strip()
MODEL = os.getenv("EMBEDDINGS_MODEL", "jina-embeddings-v3").strip()

# Legacy local model name, kept so ingest/retriever can still import it.
EMBED_MODEL_NAME = os.getenv("LOCAL_EMBED_MODEL", "all-MiniLM-L6-v2")

_REQUEST_TIMEOUT = 60
_local_model = None  # lazily loaded sentence-transformers model (local mode)


def _embed_api(texts: list[str]) -> list[list[float]]:
    if not API_KEY:
        raise RuntimeError(
            "EMBEDDINGS_API_KEY is not set. Set it (and EMBEDDINGS_BASE_URL / "
            "EMBEDDINGS_MODEL) to use a hosted embedding provider, or set "
            "EMBEDDINGS_PROVIDER=local for offline sentence-transformers."
        )
    resp = requests.post(
        f"{BASE_URL}/embeddings",
        headers={
            "Authorization": f"Bearer {API_KEY}",
            "Content-Type": "application/json",
        },
        json={"model": MODEL, "input": texts},
        timeout=_REQUEST_TIMEOUT,
    )
    if resp.status_code != 200:
        raise RuntimeError(
            f"Embedding API error {resp.status_code} from {BASE_URL}: {resp.text[:300]}"
        )
    data = resp.json().get("data", [])
    # Preserve input order (OpenAI-compatible responses include an index).
    data = sorted(data, key=lambda d: d.get("index", 0))
    return [d["embedding"] for d in data]


def _embed_local(texts: list[str]) -> list[list[float]]:
    global _local_model
    if _local_model is None:
        try:
            from sentence_transformers import SentenceTransformer
        except ImportError as exc:  # pragma: no cover
            raise RuntimeError(
                "EMBEDDINGS_PROVIDER=local needs sentence-transformers installed "
                "(pip install sentence-transformers)."
            ) from exc
        _local_model = SentenceTransformer(EMBED_MODEL_NAME)
    return [v.tolist() for v in _local_model.encode(texts, show_progress_bar=False)]


def embed_texts(texts: list[str]) -> list[list[float]]:
    """Embed a list of strings -> list of float vectors (order preserved)."""
    if not texts:
        return []
    if PROVIDER == "local":
        return _embed_local(texts)
    return _embed_api(texts)


def embed_query(text: str) -> list[float]:
    """Embed a single query string -> one float vector."""
    return embed_texts([text])[0]
