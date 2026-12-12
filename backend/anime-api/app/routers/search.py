# Búsqueda normal y ficha. Cada función valida la entrada, llama al cliente de
# AniList y devuelve modelos Anime. Ahora responden 501: sustituye el raise.
from fastapi import APIRouter, HTTPException, Query, Path

from app.schemas import Anime
from app.clients.anilist import get_many, search_anime

router = APIRouter(tags=["anime"])
MAX_ID=2_147_483_647  # Limite GraphQL de Anilist

@router.get("/search", response_model=list[Anime])
async def search(q: str = Query(..., min_length=1, max_length=50)):
    """Busca anime por título. El frontend ya la llama en api.ts."""
    query = q.strip()
    if not query:
        raise HTTPException(status_code=400, detail="El parámetro q no puede estar vacío")
    resultados = await search_anime(query)
    return resultados


@router.get("/media", response_model=list[Anime])
async def media_by_ids(ids: str):
    """Varios animes por id: /media?ids=1,5,21"""
    lista_ids_str = ids.split(",")
    try:
        lista_ids = []
        for id_str in lista_ids_str:
            id_int = int(id_str)
            if id_int < 1:
                raise ValueError
            if id_int > MAX_ID:
                raise HTTPException(status_code=400, detail=f"El id {id_int} es demasiado grande (máx {MAX_ID})")
            lista_ids.append(id_int)
    except ValueError:
        raise HTTPException(status_code=400, detail="Todos los ids deben ser enteros")
    maximo = 50
    if len(lista_ids) > maximo:
        raise HTTPException(status_code=400, detail=f"No se pueden solicitar más de {maximo} ids a la vez")
    resultados = await get_many(lista_ids)
    # Si no hay resultados, devuelve [] con 200, en frontend se mostrará "No se encontraron resultados". No es un 404.
    return resultados


@router.get("/media/{anime_id}", response_model=Anime)
async def media_detail(anime_id: int = Path(..., ge=1, le=MAX_ID)):
    """Ficha de un anime."""
    resultados = await get_many([anime_id])
    if not resultados:
        raise HTTPException(status_code=404, detail=f"No se encontró un anime con id {anime_id}")
    return resultados[0]
