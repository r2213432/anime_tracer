# Punto de entrada de anime-api.
# El gateway quita el prefijo /api/anime/, así que aquí las rutas van en la raíz:
#   /api/anime/search?q=...   -> /search
#   /api/anime/media?ids=1,2  -> /media
#   /api/anime/media/21       -> /media/21
#   /api/anime/nl-search      -> /nl-search
#
# Arranque en local (desde backend/anime-api, con el .venv activado):
#   uvicorn app.main:app --reload --port 8000 --env-file ../../.env
# Documentación automática: http://localhost:8000/docs
from fastapi import FastAPI

from app.routers import nl_search, search

# Pendiente: detrás del gateway, /docs no encontrará el openapi.json porque el
# navegador lo pide sin el prefijo. Mira el parámetro root_path de FastAPI.
app = FastAPI(title="Anime Tracer - anime-api", version="1.0.0")

app.include_router(search.router)
app.include_router(nl_search.router)


@app.get("/health")
def health():
    return {"status": "ok"}
