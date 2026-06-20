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

### 5. (Optional) Ingest the legal corpus

The backend **ingests the corpus automatically on first startup** if the vector
store is empty, so you can usually skip this. To run it manually:

```bash
# still in backend/
python ingest.py
# Takes ~1-3 minutes on first run (downloads the embedding model).
# Creates a backend/chroma_db/ folder.
```

### 6. Start the backend

```bash
cd backend
uvicorn main:app --reload --port 8000
```

On first start it will seed the directory and ingest the corpus automatically.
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
├── backend/                # ← Railway service root = "backend"
│   ├── main.py             # FastAPI app & endpoints (auto-seeds + auto-ingests on startup)
│   ├── models.py           # SQLAlchemy models
│   ├── database.py         # DB connection & session
│   ├── retriever.py        # ChromaDB + BM25 hybrid retrieval
│   ├── groq_client.py      # Groq API wrappers (classify + advisory)
│   ├── auth.py             # Password hashing + token signing
│   ├── seed_lawyers.py     # Official legal-aid directory seed
│   ├── ingest.py           # Corpus ingestion (chunk → embed → store)
│   ├── data/               # Nigerian legal corpus (.txt) — bundled with the backend
│   ├── chroma_db/          # Vector store (gitignored, auto-built)
│   ├── requirements.txt
│   └── Procfile            # Start command for Railway
├── frontend/               # ← Railway/Vercel service root = "frontend" (Next.js 14)
├── .env                    # Environment variables (gitignored)
└── README.md
```

---

## Deployment

This is a **monorepo with two apps**, so it needs **two services**, each with its
own root directory. Railway cannot build from the repo root (there is no project
there) — set the root directory per service.

### Backend → Railway

1. **New Project → Deploy from GitHub** → pick this repo.
2. In the service **Settings → Root Directory**, set it to **`backend`**.
3. Add environment **Variables**:
   - `GROQ_API_KEY` — your Groq key
   - `SECRET_KEY` — a long random string (for login tokens)
   - *(optional)* `DATABASE_URL` — a Postgres URL if you want persistent accounts/history
     (add a Railway Postgres plugin and reference its `DATABASE_URL`). Without this it
     uses SQLite, which resets on each redeploy.
4. Deploy. The `Procfile` starts it: `uvicorn main:app --host 0.0.0.0 --port $PORT`.
   On first boot it **auto-seeds the directory and ingests the corpus** — no manual step.

### Frontend → Railway or Vercel

The frontend can go on either. Set the env var **`NEXT_PUBLIC_API_URL`** to your
backend's public URL **before building** (it is baked in at build time).

- **Vercel (recommended for Next.js):** import the repo, set **Root Directory** to
  `frontend`, add `NEXT_PUBLIC_API_URL`, deploy.
- **Railway:** add a second service from the same repo, set **Root Directory** to
  `frontend`, add `NEXT_PUBLIC_API_URL`, deploy (`next start` binds to `$PORT`).

CORS already allows `*.railway.app` and `*.vercel.app`, so the two services can talk
to each other out of the box.

> **Note:** the backend depends on PyTorch + sentence-transformers, which is a large
> image and needs a fair amount of memory. If a free-tier build fails on size/memory,
> upgrade the service's resources.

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
