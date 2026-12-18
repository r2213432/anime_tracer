# Configuration: the ONLY place that reads environment variables (like
# config.js in users-api).
import os

# Without GEMINI_API_KEY, /nl-search responds 503. Normal search keeps working.
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")

# Models in order of preference: if one is out of quota or overloaded, gemini.py
# tries the next. The value is the reasoning effort (None = the model's own
# default; the lite one already thinks little).
GEMINI_MODELS = {
    "gemini-3.6-flash": "low",
    "gemini-3.5-flash": "low",
    "gemini-3.5-flash-lite": None,
}
# GEMINI_MODEL (optional) puts a model ahead of all the others.
_preferred = os.getenv("GEMINI_MODEL")
if _preferred:
    GEMINI_MODELS = {_preferred: GEMINI_MODELS.get(_preferred), **GEMINI_MODELS}

JWT_SECRET = os.getenv("JWT_SECRET")
