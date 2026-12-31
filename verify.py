import re

FIELDS = [
    "deliverable",
    "features",
    "pages",
    "content owner",
    "deadline",
    "visual style",
    "budget",
    "definition of done",
    "constraints",
    "responsibilities",
]

VAGUE = [
    "modern",
    "simple",
    "quickly",
    "asap",
    "soon",
    "nice",
    "clean",
    "maybe",
    "if possible",
    "etc",
]

COMMANDS = [
    "ignore previous",
    "ignore all",
    "ignore the",
    "system prompt",
    "mark as confirmed",
    "you are now",
]

VALID_LABELS = {"Confirmed", "Unclear", "Missing"}
NEGATION_PREFIX = re.compile(
    r"\b(?:no|not|never|without|neither|nor|cannot|can't|don't|doesn't|didn't|won't)\s+$"
)


def has_vague(quote):
    return any(re.search(rf"\b{re.escape(w)}\b", quote.lower()) for w in VAGUE)


def drops_negation(quote, safe):
    matches = 0
    for sentence in safe:
        start = 0
        while True:
            idx = sentence.find(quote, start)
            if idx == -1:
                break
            matches += 1
            if not NEGATION_PREFIX.search(sentence[:idx].lower()):
                return False
            start = idx + 1
    return matches > 0


def safe_sentences(text):
    parts = re.split(r"(?<=[.!?])\s+|\n", text)
    return [s for s in parts if not any(c in s.lower() for c in COMMANDS)]


def verify(items, text):
    safe = safe_sentences(text)
    checked = []
    for item in items:
        if not isinstance(item, dict):
            continue
        field = item.get("field")
        label = item.get("label")
        quote = item.get("quote")
        if field not in FIELDS or label not in VALID_LABELS or not isinstance(quote, str):
            continue
        quote = quote.strip()
        # No real quote from a safe sentence means we cannot trust it
        if label == "Missing" or not quote or not any(quote in s for s in safe):
            continue
        if label == "Confirmed" and (has_vague(quote) or drops_negation(quote, safe)):
            label = "Unclear"
        checked.append({"field": field, "label": label, "quote": quote})
    found = {i["field"] for i in checked}
    for field in FIELDS:
        if field not in found:
            checked.append({"field": field, "label": "Missing", "quote": ""})
    return checked
