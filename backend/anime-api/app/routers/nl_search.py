# Búsqueda en lenguaje natural: la funcionalidad principal del proyecto.
from fastapi import APIRouter, HTTPException

from app.schemas import Anime, NLSearchRequest
from app.clients import gemini, anilist
router = APIRouter(tags=["anime"])


@router.post("/nl-search", response_model=list[Anime])
async def nl_search(body: NLSearchRequest):
    """De "un chico que quiere ser el rey de los piratas" a fichas de anime."""
    # Pasos:
    #   1. titles = await gemini.guess_titles(body.description)
    #   2. Por cada título, anilist.search_anime(titulo, limit=1).
    #      Cada uno es una petición a AniList: con 5 títulos, el límite de 30
    #      por minuto da para 6 búsquedas. Aquí la caché ayuda mucho.
    #   3. Quitar repetidos por id, conservando el orden.
    #   4. Devolver la lista.
    # Opcional, para el final: exigir el JWT de users-api en esta ruta, para
    # que nadie gaste tu cuota de Gemini. Necesitaría la librería PyJWT en
    # requirements.txt y una dependencia con Depends que verifique con HS256.
    titles = await gemini.guess_titles(body.description, limit=5)
    resultados = []
    for title in titles:
        animes = await anilist.search_anime(title, limit=1)
        resultados.extend(animes)
    # Quitar repetidos por id, conservando el orden.
    seen_ids = set()
    unique_results = []
    for anime in resultados:
        if anime.id not in seen_ids:
            seen_ids.add(anime.id)
            unique_results.append(anime)
    return unique_results
