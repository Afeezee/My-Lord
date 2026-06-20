# Ingest the Nigerian legal corpus into ChromaDB.
#
# Usually you don't need to run this by hand: the backend ingests the corpus
# automatically on startup if the vector store is empty. To run it manually:
#   cd backend && python ingest.py
"""Chunk → embed → store the legal corpus in ChromaDB.

  1. Load every .txt file from backend/data/
  2. Split each into overlapping, sentence-aware chunks (~500 tokens / 50 overlap)
  3. Embed with sentence-transformers "all-MiniLM-L6-v2" (384-dim, local, free)
  4. Store chunks + metadata in the ChromaDB collection "nigerian_legal_corpus"
  5. Record each source document in the legal_documents table
"""
import os
import re
from datetime import datetime

import chromadb
from sentence_transformers import SentenceTransformer

from database import SessionLocal, init_db
from models import LegalDocument
from retriever import CHROMA_PERSIST_DIR, COLLECTION_NAME, EMBED_MODEL_NAME

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(BASE_DIR, "data")

# ~500 tokens ≈ 375 words; ~50 token overlap ≈ 37 words
CHUNK_WORDS = 375
OVERLAP_WORDS = 37

# Map each filename to a human title + category for nicer citations.
DOC_META = {
    "constitution_1999.txt": ("Constitution of Nigeria 1999", "constitutional"),
    "land_use_act_1978.txt": ("Land Use Act 1978", "property"),
    "criminal_code_act.txt": ("Criminal Code Act", "criminal"),
    "marriage_act.txt": ("Marriage Act", "family"),
    "tenancy_law_lagos.txt": ("Tenancy Law of Lagos State 2011", "tenancy"),
    "labour_act.txt": ("Labour Act", "employment"),
    "companies_allied_matters.txt": ("Companies and Allied Matters Act 2020", "corporate"),
    "consumer_protection_act.txt": ("Federal Competition and Consumer Protection Act 2018", "consumer rights"),
    "cybercrime_prohibition_act.txt": ("Cybercrimes (Prohibition) Act 2015", "cybercrime"),
    "child_rights_act.txt": ("Child Rights Act 2003", "child rights"),
}

_SENTENCE_RE = re.compile(r"(?<=[.!?;:])\s+|\n{2,}")


def split_sentences(text: str) -> list[str]:
    parts = _SENTENCE_RE.split(text.strip())
    return [p.strip() for p in parts if p.strip()]


def chunk_text(text: str) -> list[str]:
    """Sentence-aware chunking with word-based size and overlap."""
    sentences = split_sentences(text)
    chunks: list[str] = []
    current: list[str] = []
    current_words = 0

    for sent in sentences:
        words = sent.split()
        if current_words + len(words) > CHUNK_WORDS and current:
            chunks.append(" ".join(current))
            overlap: list[str] = []
            count = 0
            for s in reversed(current):
                count += len(s.split())
                overlap.insert(0, s)
                if count >= OVERLAP_WORDS:
                    break
            current = overlap[:]
            current_words = sum(len(s.split()) for s in current)
        current.append(sent)
        current_words += len(words)

    if current:
        chunks.append(" ".join(current))
    return chunks


def ingest_corpus() -> int:
    """Ingest all .txt files in backend/data into ChromaDB. Returns chunk count."""
    if not os.path.isdir(DATA_DIR):
        raise SystemExit(f"data/ folder not found at {DATA_DIR}")

    print("Loading embedding model (all-MiniLM-L6-v2)...")
    embedder = SentenceTransformer(EMBED_MODEL_NAME)

    print(f"Connecting to ChromaDB at {CHROMA_PERSIST_DIR}...")
    client = chromadb.PersistentClient(path=CHROMA_PERSIST_DIR)

    # Fresh start so re-running doesn't duplicate chunks.
    try:
        client.delete_collection(COLLECTION_NAME)
    except Exception:
        pass
    collection = client.create_collection(
        name=COLLECTION_NAME, metadata={"hnsw:space": "cosine"}
    )

    init_db()
    db = SessionLocal()

    txt_files = sorted(f for f in os.listdir(DATA_DIR) if f.endswith(".txt"))
    if not txt_files:
        raise SystemExit("No .txt files found in data/")

    total_chunks = 0
    try:
        for fname in txt_files:
            path = os.path.join(DATA_DIR, fname)
            with open(path, "r", encoding="utf-8") as fh:
                text = fh.read()

            title, category = DOC_META.get(
                fname, (fname.replace(".txt", "").replace("_", " ").title(), "general")
            )
            chunks = chunk_text(text)
            if not chunks:
                print(f"  [skip] {fname} — no content")
                continue

            ids, docs, metas, embeddings = [], [], [], []
            vecs = embedder.encode(chunks, show_progress_bar=False)
            for idx, (chunk, vec) in enumerate(zip(chunks, vecs)):
                ids.append(f"{fname}::{idx}")
                docs.append(chunk)
                metas.append({"source": title, "category": category, "chunk_index": idx})
                embeddings.append(vec.tolist())

            collection.add(ids=ids, documents=docs, metadatas=metas, embeddings=embeddings)
            total_chunks += len(chunks)
            print(f"  [ok] {title}: {len(chunks)} chunks")

            existing = (
                db.query(LegalDocument).filter(LegalDocument.title == title).first()
            )
            if existing:
                existing.chunk_count = len(chunks)
                existing.ingested_at = datetime.utcnow()
                existing.file_path = path
                existing.category = category
            else:
                db.add(
                    LegalDocument(
                        title=title,
                        source=title,
                        category=category,
                        file_path=path,
                        chunk_count=len(chunks),
                        ingested_at=datetime.utcnow(),
                    )
                )
        db.commit()
    finally:
        db.close()

    print(f"\nIngestion complete: {len(txt_files)} documents, {total_chunks} chunks.")
    return total_chunks


if __name__ == "__main__":
    ingest_corpus()
