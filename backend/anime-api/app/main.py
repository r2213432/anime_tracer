# Entry point of anime-api.
# The gateway strips the /api/anime/ prefix, so routes here live at the root:
#   /api/anime/search?q=...   -> /search
#   /api/anime/media?ids=1,2  -> /media
#   /api/anime/media/21       -> /media/21
#   /api/anime/nl-search      -> /nl-search
#
# Local run (from backend/anime-api, with the .venv activated):
#   uvicorn app.main:app --reload --port 8000 --env-file ../../.env
# Automatic docs: http://localhost:8000/docs
# Through the gateway: http://localhost:8080/api/anime/docs (the Dockerfile starts
# with --root-path /api/anime so that /docs can find openapi.json).
from fastapi import FastAPI

from app.routers import nl_search, search

app = FastAPI(title="Anime Tracer - anime-api", version="1.0.0")

app.include_router(search.router)
app.include_router(nl_search.router)


@app.get("/health")
def health():
    return {"status": "ok"}
