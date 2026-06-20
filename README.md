# My Lord — Online Legal Advisory System

> **Tagline:** *Your first counsel. Always available.*

An AI-powered legal advisory system for Nigerian law. Users describe a legal
situation in plain language, receive an advisory response grounded **strictly** in
retrieved Nigerian legal documents (no hallucinated law), and are matched with
relevant lawyers by specialisation and state.

> **Developed by [Cereus Technologies](https://cereustechnologies.com)**

---

## Project Overview

My Lord combines **Retrieval-Augmented Generation (RAG)** with a lawyer
recommendation engine:

1. A user's question is **classified** into a legal practice area.
2. A **hybrid retriever** (vector search + BM25 keyword search) pulls the most
   relevant chunks from a Nigerian legal corpus stored in ChromaDB.
3. A large language model (**Groq / Llama 3.3 70B**) writes an advisory grounded
   only in those retrieved chunks, citing its sources.
4. **Verified lawyers** matching the detected area and the user's state are
   recommended.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 14 (App Router), TypeScript, Tailwind CSS |
| Backend | FastAPI (Python 3.10+) |
| Vector store | ChromaDB (persistent) |
| Embeddings | sentence-transformers `all-MiniLM-L6-v2` (local, free) |
| Keyword search | BM25 (`rank-bm25`) |
| LLM | Groq — `llama-3.1-8b-instant` (classify) + `llama-3.3-70b-versatile` (advisory) |
| Database | SQLite by default (PostgreSQL supported via `DATABASE_URL`) |

---

## Prerequisites

- **Python 3.10+**
- **Node.js 18+**
- **A free Groq API key** — https://console.groq.com
- (Optional) PostgreSQL 15+ if you prefer it over the default SQLite

---

## Setup Instructions

### 1. Clone / open the project

```bash
cd "my-lord"
```

### 2. Set up environment variables

Copy `.env.example` to `.env` (one already exists) and add your Groq key:

```
GROQ_API_KEY=gsk_your_real_key_here
DATABASE_URL=sqlite:///./mylord.db
CHROMA_PERSIST_DIR=./chroma_db
NEXT_PUBLIC_API_URL=http://localhost:8000
```

> To use PostgreSQL instead, set `DATABASE_URL=postgresql://user:password@localhost:5432/mylord`
> and uncomment `psycopg2-binary` in `backend/requirements.txt`.

### 3. Install backend dependencies

```bash
cd backend
pip install -r requirements.txt
```

### 4. Create database tables & seed the directory

```bash
# still in backend/
python -c "from database import init_db; init_db()"
python seed_lawyers.py
```

`seed_lawyers.py` populates the directory with **real, official Nigerian
legal-aid organisations** (Legal Aid Council of Nigeria, NBA, FIDA, NHRC, Public
Complaints Commission, Lagos OPD, Citizens' Mediation Centre). Contacts were
sourced from each body's official website (June 2026) — verify before relying on
them. Real individual lawyers are added through the in-app **/register** flow and
stay hidden until verified.

### 5. Ingest the legal corpus

```bash
cd ..
python scripts/ingest.py
# Takes ~1-3 minutes on first run (downloads the embedding model).
# Creates a chroma_db/ folder in the project root.
```

### 6. Start the backend

```bash
cd backend
uvicorn main:app --reload --port 8000
```

Visit **http://localhost:8000/api/health** — you should see document and lawyer counts.

### 7. Install frontend dependencies

```bash
cd ../frontend
npm install
```

### 8. Start the frontend

```bash
npm run dev
```

Open **http://localhost:3000**.

---

## API Endpoints

| Method | Path | Description |
|---|---|---|
| `POST` | `/api/query` | Classify → hybrid-retrieve → generate grounded advisory; returns `advisory`, `detected_case_type`, `sources`, `session_id`, `query_id`. |
| `GET` | `/api/lawyers?case_type=&state=&limit=` | Recommend verified legal-aid bodies / lawyers by area and state (nationwide bodies match every state). |
| `GET` | `/api/health` | `{ status, chroma_documents, lawyers }`. |
| `POST` | `/api/feedback` | Save `{ query_id, helpful, comment }`. |
| `POST` | `/api/register-lawyer` | Opt-in lawyer registration; stored unverified and hidden from the directory until approved. |
| `POST` | `/api/auth/signup` | Create an account (name, email, password) → returns a session token. |
| `POST` | `/api/auth/login` | Log in (email, password) → returns a session token. |
| `GET` | `/api/auth/me` | Current user (requires `Authorization: Bearer <token>`). |
| `GET` | `/api/history` | The logged-in user's past questions and answers (auth required). |

---

## Project Structure

```
my-lord/
├── backend/
│   ├── main.py            # FastAPI app & endpoints
│   ├── models.py          # SQLAlchemy models
│   ├── database.py        # DB connection & session
│   ├── retriever.py       # ChromaDB + BM25 hybrid retrieval
│   ├── groq_client.py     # Groq API wrappers (classify + advisory)
│   ├── seed_lawyers.py    # Sample lawyer data
│   ├── requirements.txt
│   └── Procfile           # For Railway deployment
├── frontend/              # Next.js 14 app (app/, components/, lib/)
├── data/                  # Nigerian legal corpus (.txt)
├── scripts/
│   └── ingest.py          # Corpus ingestion (chunk → embed → store)
├── chroma_db/             # Created by ingest.py (gitignored)
├── .env                   # Environment variables
└── README.md
```

---

## Deployment (optional)

- **Backend → Railway:** push to GitHub, create a Railway service from `backend/`,
  set the `.env` variables in Railway, and it will run the `Procfile`. Run the
  ingestion step as a one-off so the deployed instance has a `chroma_db/`.
- **Frontend → Vercel:** `vercel` from `frontend/`, then set
  `NEXT_PUBLIC_API_URL` to your Railway backend URL.

---

## Disclaimer

The information provided by My Lord is for **educational purposes only** and does
**not** constitute legal advice. No lawyer–client relationship is created by using
this system. Always consult a licensed Nigerian lawyer for professional guidance.

> The legal corpus in `data/` contains **representative excerpts** prepared for
> demonstration, not the complete text of the statutes.
>
> The directory lists **real, publicly listed legal-aid organisations**. No
> private individual's contact details are collected without consent — practising
> lawyers add themselves via `/register` and are shown only after verification.

---

## Credits

Developed by **[Cereus Technologies](https://cereustechnologies.com)**.

© 2026 My Lord. All rights reserved.
