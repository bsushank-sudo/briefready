import json
import os
from google import genai
from rules import FIELDS, LABELS, SYSTEM_RULES

MAX_CHARS = 5000
MODEL = os.environ.get("GEMINI_MODEL", "gemini-helium")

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
    if not (os.environ.get("GEMINI_API_KEY") or "").strip():
        raise RuntimeError("GEMINI_API_KEY is not configured.")
    client = genai.Client()
    interaction = client.interactions.create(
        model=MODEL,
        system_instruction=SYSTEM_RULES,
        input=text,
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
