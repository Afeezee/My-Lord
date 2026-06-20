"""SQLAlchemy models for My Lord.

Uses portable column types (JSON instead of Postgres JSONB/ARRAY, String UUIDs)
so the same models work on both SQLite and PostgreSQL.
"""
import uuid
from datetime import datetime

from sqlalchemy import (
    JSON,
    Boolean,
    Column,
    DateTime,
    Float,
    Integer,
    String,
    Text,
)

from database import Base


def _uuid() -> str:
    return str(uuid.uuid4())


class Lawyer(Base):
    __tablename__ = "lawyers"

    id = Column(String(36), primary_key=True, default=_uuid)
    full_name = Column(String(200), nullable=False)
    # "organisation" for official legal-aid bodies, "lawyer" for self-registered practitioners.
    entity_type = Column(String(20), default="lawyer")
    bar_number = Column(String(50), unique=True, nullable=True)  # organisations have none
    email = Column(String(200))
    phone = Column(String(30))
    website = Column(String(300))
    state = Column(String(50), nullable=False)
    city = Column(String(100))
    address = Column(Text)
    nationwide = Column(Boolean, default=False)  # serves all states (e.g. federal bodies)
    specialisations = Column(JSON, default=list)  # list[str]
    years_experience = Column(Integer, default=0)
    rating = Column(Float, default=0.0)
    bio = Column(Text)
    is_verified = Column(Boolean, default=False)
    profile_photo_url = Column(String(500))
    created_at = Column(DateTime, default=datetime.utcnow)


class User(Base):
    __tablename__ = "users"

    id = Column(String(36), primary_key=True, default=_uuid)
    name = Column(String(200), nullable=False)
    email = Column(String(200), unique=True, nullable=False, index=True)
    password_hash = Column(String(256), nullable=False)
    salt = Column(String(64), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)


class Query(Base):
    __tablename__ = "queries"

    id = Column(String(36), primary_key=True, default=_uuid)
    user_id = Column(String(36), index=True)  # set when the asker is logged in
    session_id = Column(String(100))
    user_query = Column(Text, nullable=False)
    detected_case_type = Column(String(100))
    detected_state = Column(String(50))
    advisory_response = Column(Text)
    retrieved_chunks = Column(JSON)  # list[dict]
    created_at = Column(DateTime, default=datetime.utcnow)


class LegalDocument(Base):
    __tablename__ = "legal_documents"

    id = Column(String(36), primary_key=True, default=_uuid)
    title = Column(String(300), nullable=False)
    source = Column(String(200))
    category = Column(String(100))
    file_path = Column(String(500))
    chunk_count = Column(Integer, default=0)
    ingested_at = Column(DateTime, default=datetime.utcnow)


class Feedback(Base):
    __tablename__ = "feedback"

    id = Column(String(36), primary_key=True, default=_uuid)
    query_id = Column(String(36))
    helpful = Column(Boolean)
    comment = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow)
