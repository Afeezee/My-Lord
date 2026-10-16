# Deploying “My Lord” to Render + cron-job.org keep-alive

This replaces the old Railway setup. Both services deploy from this one repo via
[`render.yaml`](render.yaml), and a free cron pings the backend every 10 minutes
so it never hits Render's idle sleep.

---

## 1. Deploy both services (Blueprint)

1. Push the repo (with `render.yaml`) to GitHub `main`.
2. Render Dashboard → **New → Blueprint** → select this repo → **Apply**.
3. Render reads `render.yaml` and creates two services:
   - **mylord-backend** (FastAPI / Python)
   - **mylord-frontend** (Next.js / Node)
4. When prompted, fill the secret env vars:
   - **`GROQ_API_KEY`** → your Groq key (from https://console.groq.com/keys).
   - **`EMBEDDINGS_API_KEY`** → a free embeddings key (Jina AI by default — get
     one at https://jina.ai/embeddings, no credit card). See §3.
   - `SECRET_KEY` is generated automatically; `NEXT_PUBLIC_API_URL` is wired to
     the backend's host automatically.
5. First build takes a few minutes (the backend installs torch +
   sentence-transformers). On first boot the backend auto-seeds the legal-aid
   directory and auto-ingests the corpus into ChromaDB — no manual steps.

Resulting URLs look like:

- Backend → `https://mylord-backend.onrender.com`
- Frontend → `https://mylord-frontend.onrender.com`

> CORS already allows `*.onrender.com`, so the frontend can call the backend
> out of the box.

---

## 2. Keep-alive with cron-job.org (every 10 min)

Render **free web services sleep after ~15 min of inactivity**, and the next
request then pays a cold-start penalty (made worse here by the embedding model
loading). A 10-minute ping keeps the backend warm.

1. Create a free account at https://cron-job.org.
2. **Create cronjob**:
   - **Title:** `My Lord keep-alive`
   - **URL:** `https://mylord-backend.onrender.com/healthz`
   - **Schedule:** Every 10 minutes (`*/10 * * * *`)
   - **Request method:** GET
   - Enable "Save responses" if you want a visible 200-OK log.
3. Save. `/healthz` is intentionally light — it returns `{"status":"ok"}`
   without touching the database or the embedding model, so the ping keeps the
   instance awake cheaply.

> Only the **backend** needs this. The Next.js frontend also sleeps on free, but
> you can either add a second cronjob for `https://mylord-frontend.onrender.com/`
> or just let it cold-start when someone opens the site.

---

## 3. Embeddings run on a hosted API (keeps RAM low)

Render's free web service gives **512 MB RAM**. Loading PyTorch +
`sentence-transformers` in-process overruns that, so embeddings are computed by
a hosted **OpenAI-compatible** API instead — PyTorch is no longer a runtime
dependency. This is configured in `backend/embeddings.py` and controlled by env
vars (already set in `render.yaml`, except the secret key):

| Var | Default | Notes |
|-----|---------|-------|
| `EMBEDDINGS_PROVIDER` | `api` | `local` falls back to sentence-transformers for offline dev |
| `EMBEDDINGS_BASE_URL` | `https://api.jina.ai/v1` | any OpenAI-compatible provider |
| `EMBEDDINGS_MODEL` | `jina-embeddings-v3` | provider's model id |
| `EMBEDDINGS_API_KEY` | — (secret) | **you set this in the dashboard** |

**Get a free key:** Jina AI (https://jina.ai/embeddings) — free tier, no credit
card, fine for this ~20-chunk corpus. To use a different provider, change the
three non-secret vars:

- **OpenAI** → base `https://api.openai.com/v1`, model `text-embedding-3-small`
- **DeepInfra** → base `https://api.deepinfra.com/v1/openai`, model `BAAI/bge-small-en-v1.5`

Changing provider is safe mid-project: a fresh deploy re-ingests the corpus, so
the stored vectors always match whatever model is active (dimensions can differ
between providers). For **local** offline dev, set `EMBEDDINGS_PROVIDER=local`
and `pip install sentence-transformers==3.3.1`.

> Even without PyTorch, if the backend ever OOMs you can bump `plan: free` →
> `plan: starter` for `mylord-backend` in `render.yaml`.

---

## 4. Data persistence note

Free Render instances have **ephemeral disk** — `mylord.db` (SQLite) and
`chroma_db/` reset on every deploy/restart. The corpus and legal-aid directory
self-heal on startup, but **registered user accounts and query history do not
survive a restart**. For durable data, add a Render **Disk** (paid) mounted at
`backend/`, or move `DATABASE_URL` to a managed Postgres. The models already use
portable column types, so a `postgresql://` URL works without code changes.

---

## 5. What changed in the code for Render

- `render.yaml` — Blueprint for both services (new).
- `backend/main.py` — CORS now allows `*.onrender.com`; added light `/healthz`.
- `frontend/lib/api.ts` — accepts a scheme-less `NEXT_PUBLIC_API_URL` (Render
  passes the backend as a bare host) and defaults it to `https://`.
- `backend/embeddings.py` — new pluggable embedding module (hosted API, no
  PyTorch at runtime; `local` fallback for offline dev).
- `backend/retriever.py` / `backend/ingest.py` — now embed via `embeddings.py`.
- `backend/requirements.txt` — dropped `sentence-transformers` (and its torch
  dependency); added `requests`.

The Railway `backend/Procfile` is left in place and is harmless on Render.
