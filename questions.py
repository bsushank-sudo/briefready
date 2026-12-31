# Listed in order of importance
QUESTIONS = {
    "deliverable": "What exactly should we deliver?",
    "features": "What must users be able to do?",
    "pages": "Which pages or screens do you need?",
    "deadline": "Which date do you need it by?",
    "content owner": "Who will provide the text and images?",
    "definition of done": "What must be true for you to call it finished?",
    "budget": "What budget do you have in mind?",
    "visual style": "Could you share two or three examples you like?",
    "constraints": "Are there any technical or other limits we should know?",
    "responsibilities": "Who reviews and approves the work?",
}


def questions(items, limit=5):
    result = []
    for field, question in QUESTIONS.items():
        unclear = [
            i["quote"] for i in items
            if i["field"] == field and i["label"] == "Unclear"
        ]
        missing = any(
            i["field"] == field and i["label"] == "Missing" for i in items
        )
        if unclear:
            result.append(f'You mentioned "{unclear[0]}". {question}')
        elif missing:
            result.append(question)
    return result[:limit]


def brief(items):
    lines = {}
    for field in QUESTIONS:
        has_unclear = any(
            i["field"] == field and i["label"] == "Unclear" for i in items
        )
        if has_unclear:
            lines[field] = "To be confirmed"
            continue
        confirmed = list(dict.fromkeys(
            i["quote"] for i in items
            if i["field"] == field and i["label"] == "Confirmed"
        ))
        lines[field] = "; ".join(confirmed) or "To be confirmed"
    return lines
