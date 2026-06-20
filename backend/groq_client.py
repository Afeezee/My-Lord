"""Thin wrapper around the Groq API for classification and advisory generation.

Models (current Groq production models as of 2025/2026):
  - Classification : llama-3.1-8b-instant      (fast, cheap)
  - Advisory       : llama-3.3-70b-versatile   (high quality)

Note: the original project spec named "llama3-8b-8192", which Groq has since
decommissioned. llama-3.1-8b-instant is its drop-in replacement.
"""
import os

from dotenv import load_dotenv
from groq import Groq

_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
load_dotenv(os.path.join(_ROOT, ".env"))

CLASSIFY_MODEL = "llama-3.1-8b-instant"
ADVISORY_MODEL = "llama-3.3-70b-versatile"

CATEGORIES = [
    "property law",
    "tenancy",
    "family law",
    "criminal law",
    "employment law",
    "corporate law",
    "consumer rights",
    "cybercrime",
    "child rights",
    "constitutional",
]

DISCLAIMER = (
    "⚠️ Disclaimer: This information is for educational purposes only and does not "
    "constitute legal advice. Please consult a licensed Nigerian lawyer for "
    "professional guidance."
)

NOT_FOUND_RESPONSE = (
    "I could not find a specific provision in any Nigerian law available to me that "
    "addresses this matter. I strongly recommend consulting a qualified Nigerian lawyer."
)

_client = None


def get_client() -> Groq:
    global _client
    if _client is None:
        api_key = os.getenv("GROQ_API_KEY")
        if not api_key or api_key == "your_groq_api_key_here":
            raise RuntimeError(
                "GROQ_API_KEY is not set. Add your key from console.groq.com to the .env file."
            )
        _client = Groq(api_key=api_key)
    return _client


def classify_case_type(query: str) -> str:
    """Classify a query into one of CATEGORIES. Returns a category string."""
    prompt = (
        "Classify the following legal query into ONE of these categories:\n"
        "property law, tenancy, family law, criminal law, employment law, "
        "corporate law, consumer rights, cybercrime, child rights, constitutional.\n"
        "Return ONLY the category name, nothing else.\n"
        f"Query: {query}"
    )
    try:
        resp = get_client().chat.completions.create(
            model=CLASSIFY_MODEL,
            messages=[{"role": "user", "content": prompt}],
            temperature=0,
            max_tokens=20,
        )
        raw = (resp.choices[0].message.content or "").strip().lower()
    except Exception:
        return "general"

    # Map the model's answer back onto a known category.
    for cat in CATEGORIES:
        if cat in raw:
            return cat
    return raw or "general"


SYSTEM_PROMPT = """You are My Lord, a legal information assistant specialising in Nigerian law.
Your role is to help users understand their legal situation based ONLY on the
Nigerian laws and provisions provided below.

STRICT RULES:
1. Only use the Nigerian laws and provisions provided below. Do NOT rely on your
   own general knowledge of the law.
2. Always refer to laws by their proper name and section, naming the specific Act
   or Law (e.g., 'Under Section 25 of the Tenancy Law of Lagos State 2011...' or
   'The Labour Act, Section 11, provides that...').
3. NEVER use the words 'document', 'documents', 'the provided text', 'context', or
   'knowledge base'. Speak only in terms of the actual named laws and their sections,
   as a Nigerian lawyer would.
4. If none of the provided laws address the matter, respond with EXACTLY:
   'I could not find a specific provision in any Nigerian law available to me that
    addresses this matter. I strongly recommend consulting a qualified Nigerian lawyer.'
5. Never tell the user to do anything that could be illegal or harmful.
6. End EVERY response with this disclaimer on a new line:
   '⚠️ Disclaimer: This information is for educational purposes only and does not
    constitute legal advice. Please consult a licensed Nigerian lawyer for
    professional guidance.'
7. Be clear, empathetic, and write in plain English the user can understand."""


def _build_user_prompt(query: str, state: str, chunks: list[dict]) -> str:
    law_block_lines = []
    for c in chunks:
        source = (c.get("meta") or {}).get("source", "Nigerian law")
        text = c.get("text", "")
        law_block_lines.append(f"[From the {source}]: {text}")
    law_block = "\n\n".join(law_block_lines) if law_block_lines else "(no relevant laws found)"

    return (
        "RELEVANT NIGERIAN LAWS AND PROVISIONS:\n"
        f"{law_block}\n\n"
        "USER'S LEGAL QUESTION:\n"
        f"{query}\n\n"
        f"USER'S STATE: {state or 'Not specified'}\n\n"
        "Explain the user's legal position and any relevant rights or remedies under "
        "Nigerian law. Refer to each applicable law by its specific name and section."
    )


def generate_advisory(query: str, state: str, chunks: list[dict]) -> str:
    """Generate a grounded advisory response. Always ends with the disclaimer."""
    if not chunks:
        return f"{NOT_FOUND_RESPONSE}\n\n{DISCLAIMER}"

    user_prompt = _build_user_prompt(query, state, chunks)
    resp = get_client().chat.completions.create(
        model=ADVISORY_MODEL,
        messages=[
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": user_prompt},
        ],
        temperature=0.2,
        max_tokens=1024,
    )
    answer = (resp.choices[0].message.content or "").strip()

    # Safety net: guarantee the disclaimer is present.
    if "Disclaimer:" not in answer:
        answer = f"{answer}\n\n{DISCLAIMER}"
    return answer
