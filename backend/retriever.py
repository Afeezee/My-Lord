"""Hybrid retrieval: ChromaDB vector search + BM25 keyword search.

The combined score for each candidate chunk is:
    score = 0.6 * vector_similarity + 0.4 * normalised_bm25_score

The top 5 chunks become the context for the advisory LLM.
"""
import os

import chromadb
from dotenv import load_dotenv
from rank_bm25 import BM25Okapi
from sentence_transformers import SentenceTransformer

_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
load_dotenv(os.path.join(_ROOT, ".env"))

CHROMA_PERSIST_DIR = os.path.join(
    _ROOT, os.getenv("CHROMA_PERSIST_DIR", "./chroma_db").lstrip("./")
)
COLLECTION_NAME = "nigerian_legal_corpus"
EMBED_MODEL_NAME = "all-MiniLM-L6-v2"


class HybridRetriever:
    def __init__(self):
        self.embedder = SentenceTransformer(EMBED_MODEL_NAME)
        self.client = chromadb.PersistentClient(path=CHROMA_PERSIST_DIR)
        self.collection = self.client.get_or_create_collection(
            name=COLLECTION_NAME, metadata={"hnsw:space": "cosine"}
        )
        self._load_bm25()

    def _load_bm25(self):
        """Pull the whole corpus into memory and build a BM25 index over it."""
        data = self.collection.get(include=["documents", "metadatas"])
        self.corpus_texts: list[str] = data.get("documents") or []
        self.corpus_metas: list[dict] = data.get("metadatas") or []
        if self.corpus_texts:
            tokenized = [t.lower().split() for t in self.corpus_texts]
            self.bm25 = BM25Okapi(tokenized)
        else:
            self.bm25 = None

    @property
    def document_count(self) -> int:
        return len(self.corpus_texts)

    def retrieve(self, query: str, top_k: int = 5) -> list[dict]:
        """Return the top_k chunks as dicts: {text, meta, vec_sim, bm25, score}."""
        if not self.corpus_texts:
            return []

        candidates: dict[str, dict] = {}

        # (a) Vector search — top 10 by cosine similarity
        q_emb = self.embedder.encode(query).tolist()
        vres = self.collection.query(
            query_embeddings=[q_emb],
            n_results=min(10, len(self.corpus_texts)),
            include=["documents", "metadatas", "distances"],
        )
        v_docs = vres["documents"][0]
        v_metas = vres["metadatas"][0]
        v_dists = vres["distances"][0]
        for doc, meta, dist in zip(v_docs, v_metas, v_dists):
            sim = 1.0 - float(dist)  # cosine distance -> similarity
            candidates[doc] = {"text": doc, "meta": meta, "vec_sim": sim, "bm25": 0.0}

        # (b) Keyword search — top 10 by BM25
        if self.bm25 is not None:
            scores = self.bm25.get_scores(query.lower().split())
            max_score = max(scores) if len(scores) and max(scores) > 0 else 1.0
            top_idx = sorted(
                range(len(scores)), key=lambda i: scores[i], reverse=True
            )[:10]
            for i in top_idx:
                if scores[i] <= 0:
                    continue
                text = self.corpus_texts[i]
                norm = scores[i] / max_score
                if text in candidates:
                    candidates[text]["bm25"] = norm
                else:
                    candidates[text] = {
                        "text": text,
                        "meta": self.corpus_metas[i],
                        "vec_sim": 0.0,
                        "bm25": norm,
                    }

        # (c) Merge + dedupe (done via dict keyed on text), keep top 12, then re-rank
        merged = list(candidates.values())[:12]
        for c in merged:
            c["score"] = 0.6 * c["vec_sim"] + 0.4 * c["bm25"]
        merged.sort(key=lambda c: c["score"], reverse=True)
        return merged[:top_k]


# Lazily instantiated singleton (the embedding model loads on first use).
_retriever: HybridRetriever | None = None


def get_retriever() -> HybridRetriever:
    global _retriever
    if _retriever is None:
        _retriever = HybridRetriever()
    return _retriever
