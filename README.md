# BriefReady

A client-request analysis tool built by **Team Code Crew**. Paste a vague client message (for example, `"Build a modern website quickly"`), and BriefReady extracts key requirements, checks them in code, labels each field as **Confirmed**, **Unclear**, or **Missing** with verbatim quotes, builds a brief using confirmed details only (`"To be confirmed"` otherwise), and generates up to five follow-up questions.

```text
Page -> app.py -> llm.py (uses rules.py) -> verify.py -> questions.py -> Page
```

## Team Contributions

| Member | Files | Contribution |
|--------|-------|--------------|
| **Hemanth** | `llm.py`, `rules.py`, `app.py` | Gemini API integration, extraction and anti-hallucination prompt rules, and initial Flask backend setup |
| **Jin** | `verify.py`, `questions.py`, `app.py`, `test_backend.py`, `.env.example`, `requirements.txt` | Quote verification, vague-word, negation, and prompt-injection checks, brief and follow-up question generation, `app.py` request validation hardening, offline backend tests, and setup docs |
| **Thanushka** | `templates/`, `static/` | Frontend UI and user interaction |

## Setup

Requires **Python 3.11+** (for `google-genai`).

```bash
pip install -r requirements.txt
```

Set your Gemini API key as an environment variable (see `.env.example` — never commit real keys):

```powershell
$env:GEMINI_API_KEY="your_gemini_api_key_here"
python app.py
```

Run offline backend checks (no API key or extra packages required):

```bash
python -m unittest test_backend.py
```

## Backend API Contract

- `GET /` — renders `templates/index.html`
- `POST /analyse` — request JSON: `{"text": "Build a modern website quickly"}`
  - Success (`200`): `{"items": [...], "brief": {...}, "questions": [...]}`
  - Error (`400` / `500`): `{"error": "message"}`

## Safety & Known Limits

- Keep `GEMINI_API_KEY` in an environment variable, never in code or GitHub.
- Client messages are not saved or logged (`store=False`, logs exception type only).
- Messages are capped at 5,000 characters in `llm.py`.
- Frontend should render results with `textContent` (not `innerHTML`) and inform users that submitted text is sent to Google (leave out private details).
- A real quote can still be assigned the wrong field or label, so the user must review and edit before sending.
- The vague-word and command-phrase lists catch common cases only.
- If the Gemini API fails, the app currently returns an error (no non-AI word-list fallback yet).

## Disclosure

We used **Gemini Antigravity** as an assistant while building BriefReady.
