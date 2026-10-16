"""My Lord — FastAPI backend.

Endpoints:
  POST /api/query     — grounded legal advisory (hybrid retrieval + Groq)
  GET  /api/lawyers   — lawyer recommendations by case type / state
  GET  /api/health    — service + corpus + lawyer counts
  POST /api/feedback  — store helpful/unhelpful rating

Run:  uvicorn main:app --reload --port 8000
"""
import uuid
from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI, Header, HTTPException, Query as QueryParam
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from sqlalchemy.orm import Session

from auth import create_token, hash_password, verify_password, verify_token
from database import get_db, init_db
from groq_client import classify_case_type, generate_advisory
from models import Feedback, Lawyer, Query, User
from retriever import get_retriever


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Create tables.
    init_db()

    # Seed the legal-aid directory if it's empty (e.g. a fresh deployment).
    try:
        from seed_lawyers import seed_if_empty

        n = seed_if_empty()
        if n:
            print(f"[startup] seeded {n} legal-aid bodies")
    except Exception as exc:  # pragma: no cover - startup diagnostics
        print(f"[startup] could not seed directory: {exc}")

    # Warm up the retriever; ingest the corpus automatically if the store is empty.
    try:
        retriever = get_retriever()
        if retriever.document_count == 0:
            print("[startup] vector store empty — ingesting legal corpus...")
            from ingest import ingest_corpus

            ingest_corpus()
            retriever.reload()
            print(f"[startup] corpus ready: {retriever.document_count} chunks")
    except Exception as exc:  # pragma: no cover - startup diagnostics
        print(f"[startup] retriever not ready: {exc}")
    yield


app = FastAPI(title="My Lord — Legal Advisory API", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_origin_regex=r"https://.*\.(railway\.app|vercel\.app|onrender\.com)",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── Schemas ──────────────────────────────────────────────────────
class QueryRequest(BaseModel):
    query: str
    state: str | None = None
    session_id: str | None = None


class FeedbackRequest(BaseModel):
    query_id: str
    helpful: bool
    comment: str | None = None


class RegisterLawyerRequest(BaseModel):
    full_name: str
    email: str | None = None
    phone: str | None = None
    state: str
    city: str | None = None
    bar_number: str | None = None
    specialisations: list[str] = []
    years_experience: int | None = 0
    bio: str | None = None


class SignupRequest(BaseModel):
    name: str
    email: str
    password: str


class LoginRequest(BaseModel):
    email: str
    password: str


# ── Auth dependencies ────────────────────────────────────────────
def get_optional_user(
    authorization: str | None = Header(default=None),
    db: Session = Depends(get_db),
) -> User | None:
    if not authorization or not authorization.lower().startswith("bearer "):
        return None
    uid = verify_token(authorization.split(" ", 1)[1].strip())
    if not uid:
        return None
    return db.query(User).filter(User.id == uid).first()


def get_current_user(user: User | None = Depends(get_optional_user)) -> User:
    if user is None:
        raise HTTPException(status_code=401, detail="Authentication required.")
    return user


# ── POST /api/query ──────────────────────────────────────────────
@app.post("/api/query")
def create_query(
    body: QueryRequest,
    db: Session = Depends(get_db),
    user: User | None = Depends(get_optional_user),
):
    if not body.query or not body.query.strip():
        raise HTTPException(status_code=400, detail="Query must not be empty.")

    session_id = body.session_id or str(uuid.uuid4())

    # STEP 1 — classify
    case_type = classify_case_type(body.query)

    # STEP 2 — hybrid retrieval (top 5)
    chunks = get_retriever().retrieve(body.query, top_k=5)

    # STEP 3 — advisory generation
    try:
        advisory = generate_advisory(body.query, body.state or "", chunks)
    except RuntimeError as exc:
        # Most commonly: GROQ_API_KEY missing/placeholder.
        raise HTTPException(status_code=503, detail=str(exc))
    except Exception as exc:  # e.g. Groq rate limit / network error
        raise HTTPException(
            status_code=502,
            detail=f"The advisory service is temporarily unavailable: {exc}",
        )

    sources = list(
        dict.fromkeys(
            (c.get("meta") or {}).get("source", "Unknown source") for c in chunks
        )
    )

    # STEP 4 — persist
    record = Query(
        user_id=user.id if user else None,
        session_id=session_id,
        user_query=body.query,
        detected_case_type=case_type,
        detected_state=body.state,
        advisory_response=advisory,
        retrieved_chunks=[
            {
                "text": c["text"],
                "source": (c.get("meta") or {}).get("source"),
                "category": (c.get("meta") or {}).get("category"),
                "score": round(c.get("score", 0.0), 4),
            }
            for c in chunks
        ],
    )
    db.add(record)
    db.commit()
    db.refresh(record)

    return {
        "advisory": advisory,
        "detected_case_type": case_type,
        "sources": sources,
        "session_id": session_id,
        "query_id": record.id,
    }


# ── GET /api/lawyers ─────────────────────────────────────────────
def _matches_case_type(specs: list[str] | None, case_type: str) -> bool:
    if not specs:
        return False
    ct = case_type.lower().strip()
    for s in specs:
        sl = (s or "").lower()
        if ct in sl or sl in ct:
            return True
    return False


def _serialise_lawyer(law: Lawyer) -> dict:
    return {
        "id": law.id,
        "full_name": law.full_name,
        "entity_type": law.entity_type or "lawyer",
        "state": law.state,
        "city": law.city,
        "address": law.address,
        "nationwide": bool(law.nationwide),
        "website": law.website,
        "specialisations": law.specialisations or [],
        "years_experience": law.years_experience,
        "rating": law.rating,
        "bio": law.bio,
        "contact": {"email": law.email, "phone": law.phone},
    }


@app.get("/api/lawyers")
def get_lawyers(
    case_type: str = QueryParam(..., description="e.g. tenancy"),
    state: str | None = None,
    limit: int = QueryParam(3, ge=1, le=10),
    db: Session = Depends(get_db),
):
    verified = (
        db.query(Lawyer)
        .filter(Lawyer.is_verified.is_(True))
        .all()
    )

    # Filter by specialisation (case-insensitive, in Python for portability).
    matched = [law for law in verified if _matches_case_type(law.specialisations, case_type)]

    def _sort_key(law: Lawyer):
        return ((law.rating or 0.0), (law.years_experience or 0))

    def _serves_state(law: Lawyer) -> bool:
        # Nationwide bodies serve every state.
        return bool(law.nationwide) or (
            bool(state) and (law.state or "").lower() == state.lower()
        )

    note = None
    if state:
        in_state = [law for law in matched if _serves_state(law)]
        others = [law for law in matched if law not in in_state]
        result = in_state + others  # state-relevant (incl. nationwide) first
        state_match = len(in_state) > 0
    else:
        result = matched
        state_match = True

    result.sort(key=_sort_key, reverse=True)  # stable: preserves the ordering above
    top = result[:limit]

    if state and any(not _serves_state(law) for law in top):
        note = "Some listed services are based in other states."

    return {
        "lawyers": [_serialise_lawyer(law) for law in top],
        "state_match": state_match,
        "total_found": len(matched),
        "note": note,
    }


# ── GET /healthz ─────────────────────────────────────────────────
# Ultra-light liveness ping. No DB or retriever access, so the keep-alive
# cron (cron-job.org, every 10 min) can hold the Render free instance awake
# without waking up ChromaDB / the embedding model on every hit.
@app.get("/healthz")
def healthz():
    return {"status": "ok"}


# ── GET /api/health ──────────────────────────────────────────────
@app.get("/api/health")
def health(db: Session = Depends(get_db)):
    try:
        chroma_count = get_retriever().document_count
    except Exception:
        chroma_count = 0
    lawyer_count = db.query(Lawyer).count()
    return {"status": "ok", "chroma_documents": chroma_count, "lawyers": lawyer_count}


# ── POST /api/feedback ───────────────────────────────────────────
@app.post("/api/feedback")
def submit_feedback(body: FeedbackRequest, db: Session = Depends(get_db)):
    fb = Feedback(query_id=body.query_id, helpful=body.helpful, comment=body.comment)
    db.add(fb)
    db.commit()
    db.refresh(fb)
    return {"status": "saved", "feedback_id": fb.id}


# ── POST /api/register-lawyer ────────────────────────────────────
@app.post("/api/register-lawyer")
def register_lawyer(body: RegisterLawyerRequest, db: Session = Depends(get_db)):
    """Opt-in registration for real lawyers. Stored as unverified (is_verified=False)
    so it does NOT appear in recommendations until an admin verifies it."""
    if not body.full_name.strip() or not body.state.strip():
        raise HTTPException(status_code=400, detail="Full name and state are required.")

    if body.bar_number:
        exists = db.query(Lawyer).filter(Lawyer.bar_number == body.bar_number).first()
        if exists:
            raise HTTPException(
                status_code=409,
                detail="A lawyer with this bar number is already registered.",
            )

    law = Lawyer(
        full_name=body.full_name.strip(),
        entity_type="lawyer",
        bar_number=body.bar_number or None,
        email=body.email,
        phone=body.phone,
        state=body.state,
        city=body.city,
        specialisations=[s for s in (body.specialisations or []) if s],
        years_experience=body.years_experience or 0,
        bio=body.bio,
        nationwide=False,
        rating=0.0,
        is_verified=False,  # pending verification — hidden from the directory until approved
    )
    db.add(law)
    db.commit()
    db.refresh(law)
    return {
        "status": "received",
        "id": law.id,
        "message": (
            "Thank you. Your registration is pending verification and will appear "
            "in the directory once approved."
        ),
    }


# ── Auth: signup / login / me ────────────────────────────────────
def _user_public(u: User) -> dict:
    return {"id": u.id, "name": u.name, "email": u.email}


@app.post("/api/auth/signup")
def signup(body: SignupRequest, db: Session = Depends(get_db)):
    name = body.name.strip()
    email = body.email.strip().lower()
    if not name or not email or not body.password:
        raise HTTPException(status_code=400, detail="Name, email and password are required.")
    if len(body.password) < 6:
        raise HTTPException(status_code=400, detail="Password must be at least 6 characters.")
    if db.query(User).filter(User.email == email).first():
        raise HTTPException(status_code=409, detail="An account with this email already exists.")

    salt, pw_hash = hash_password(body.password)
    user = User(name=name, email=email, password_hash=pw_hash, salt=salt)
    db.add(user)
    db.commit()
    db.refresh(user)
    return {"token": create_token(user.id), "user": _user_public(user)}


@app.post("/api/auth/login")
def login(body: LoginRequest, db: Session = Depends(get_db)):
    email = body.email.strip().lower()
    user = db.query(User).filter(User.email == email).first()
    if not user or not verify_password(body.password, user.salt, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password.")
    return {"token": create_token(user.id), "user": _user_public(user)}


@app.get("/api/auth/me")
def me(user: User = Depends(get_current_user)):
    return _user_public(user)


# ── GET /api/history ─────────────────────────────────────────────
@app.get("/api/history")
def history(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(Query)
        .filter(Query.user_id == user.id)
        .order_by(Query.created_at.desc())
        .limit(50)
        .all()
    )
    items = []
    for r in rows:
        sources = list(
            dict.fromkeys(
                c.get("source")
                for c in (r.retrieved_chunks or [])
                if c.get("source")
            )
        )
        items.append(
            {
                "id": r.id,
                "query": r.user_query,
                "case_type": r.detected_case_type,
                "state": r.detected_state,
                "advisory": r.advisory_response,
                "sources": sources,
                "created_at": r.created_at.isoformat() if r.created_at else None,
            }
        )
    return {"history": items}


@app.get("/")
def root():
    return {"name": "My Lord", "tagline": "Your first counsel. Always available."}
