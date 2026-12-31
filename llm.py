import json
import os
import re
from pathlib import Path
from google import genai
from rules import FIELDS, LABELS, SYSTEM_RULES

ENV_PATH = Path(__file__).resolve().parent / ".env"


def _load_env_file(path=ENV_PATH):
    if not path.is_file():
        return
    for raw_line in path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        key = key.strip()
        value = value.strip()
        if not key:
            continue
        if len(value) >= 2 and value[0] == value[-1] and value[0] in ('"', "'"):
            value = value[1:-1]
        os.environ.setdefault(key, value)


_load_env_file()

MAX_CHARS = 5000
MODEL = os.environ.get("GEMINI_MODEL", "gemini-3.5-flash-lite")
_PLACEHOLDER_KEYS = {"your_gemini_api_key_here"}

_URL_RE = re.compile(r"https?://[^\s<>'\"\]]+[^\s<>'\"\].,;:!?)]|https?://[^\s<>'\"\].,;:!?)]")
_EMAIL_RE = re.compile(r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b")
_SECRET_RE = re.compile(
    r"\b(?:sk-[A-Za-z0-9_-]{6,}|AIza[0-9A-Za-z_-]{8,}|ghp_[A-Za-z0-9]{8,}|AKIA[0-9A-Z]{8,})\b"
)
_PHONE_RE = re.compile(r"(?<!\w)(?:\+?\(?\d[\d\s().-]{8,}\d)(?!\w)")


def redact_private_info(text):
    text = _URL_RE.sub("[URL]", text)
    text = _EMAIL_RE.sub("[EMAIL]", text)
    text = _SECRET_RE.sub("[SECRET]", text)

    def _replace_phone(match):
        digits = sum(ch.isdigit() for ch in match.group(0))
        return "[PHONE]" if digits >= 10 else match.group(0)

    return _PHONE_RE.sub(_replace_phone, text)

RESPONSE_SCHEMA = {
    "type": "object",
    "properties": {
        "items": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "field": {"type": "string", "enum": FIELDS},
                    "label": {"type": "string", "enum": LABELS},
                    "quote": {"type": "string"},
                },
                "required": ["field", "label", "quote"],
            },
        }
    },
    "required": ["items"],
}


def _validate_items(raw_items):
    if not isinstance(raw_items, list):
        raise RuntimeError("AI response did not contain an items list.")

    cleaned = []
    for item in raw_items:
        if not isinstance(item, dict):
            continue
        field = item.get("field")
        label = item.get("label")
        quote = item.get("quote")
        if field in FIELDS and label in LABELS and isinstance(quote, str):
            cleaned.append({"field": field, "label": label, "quote": quote})
    return cleaned


def analyse(text):
    if not isinstance(text, str) or not text.strip():
        raise ValueError("Please enter a client message to analyse.")

    text = text.strip()
    if len(text) > MAX_CHARS:
        raise ValueError(f"Message must be {MAX_CHARS:,} characters or fewer.")

    # Reads GEMINI_API_KEY from the environment; never store or log client text.
    api_key = os.environ.get("GEMINI_API_KEY")
    if api_key is not None and api_key.strip().lower() in _PLACEHOLDER_KEYS:
        raise RuntimeError("GEMINI_API_KEY is not configured.")
    try:
        client = genai.Client()
    except ValueError as e:
        raise RuntimeError("GEMINI_API_KEY is not configured.") from e
    interaction = client.interactions.create(
        model=MODEL,
        system_instruction=SYSTEM_RULES,
        input=redact_private_info(text),
        store=False,
        response_format={
            "type": "text",
            "mime_type": "application/json",
            "schema": RESPONSE_SCHEMA,
        },
    )

    if not interaction.output_text:
        raise RuntimeError("AI returned an empty response.")

    data = json.loads(interaction.output_text)
    if not isinstance(data, dict):
        raise RuntimeError("AI response must be a JSON object.")
    return _validate_items(data.get("items"))
