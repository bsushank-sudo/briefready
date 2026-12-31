# BriefReady

A client-request analysis tool built by **Team Code Crew**. Paste a vague client message (for example, `"Build a modern website quickly"`), and BriefReady extracts key requirements, checks them in code, labels each field as **Confirmed**, **Unclear**, or **Missing** with verbatim quotes, builds a brief using confirmed details only (`"To be confirmed"` otherwise), and generates up to five follow-up questions.

```text
Page -> app.py -> llm.py (uses rules.py) -> verify.py -> questions.py -> Page
```

## Team Contributions

| Member | Files | Contribution |
|--------|-------|--------------|
| **Hemanth** | `llm.py`, `rules.py`, `app.py` | Gemini API integration, extraction and anti-hallucination prompt rules, and initial Flask backend setup |
| **Jin** | `verify.py`, `questions.py`, `app.py` | Quote verification, vague-word and prompt-injection checks, brief and follow-up question generation, and `app.py` request validation hardening |
| **Thanushka** | `templates/`, `static/` | Frontend UI and user interaction |

## Disclosure

We used **Gemini Antigravity** as an assistant while building BriefReady.
