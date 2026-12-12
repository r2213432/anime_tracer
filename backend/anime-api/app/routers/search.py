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
    # Pasos:
    #
    # 1. Límites de q. Se ponen en la firma, no dentro de la función.
    #    Query viene de "fastapi" y es como Field, pero para parámetros de la
    #    URL. Forma general, con otro parámetro de ejemplo:
    #        page: int = Query(1, ge=1)
    #    El primer valor es el de por defecto; "..." significa obligatorio.
    #    En textos se usa min_length / max_length. Si no se cumplen, FastAPI
    #    responde 422 sin llegar a entrar en la función.
    #
    # 2. Los espacios. q="    " supera un min_length, pero tras strip() queda
    #    vacío. Comprueba el texto YA recortado y lanza HTTPException 400.
    #
    # 3. Llamar al cliente. Importa el módulo desde app.clients (mira cómo se
    #    importa Anime arriba). search_anime es "async": sin "await" no obtienes
    #    la lista, sino una corrutina sin ejecutar, y FastAPI falla con un 500.
    #
    # 4. Devolver. La lista de Anime se devuelve tal cual; response_model la
    #    convierte a JSON. Sin resultados es [] con 200, no un 404.
    #
    # No necesitas try/except: _query ya traduce los fallos de AniList a 429/502.
    #
    # Para probar en /docs:
    #   q=frieren      -> 200 con resultados
    #   q=zzzzqqqq     -> 200 con []
    #   q=a   o  nada  -> 422 (según el mínimo que elijas)
    #   q=(4 espacios) -> 400
    query = q.strip()
    if not query:
        raise HTTPException(status_code=400, detail="El parámetro q no puede estar vacío")
    resultados = await search_anime(query)
    return resultados


@router.get("/media", response_model=list[Anime])
async def media_by_ids(ids: str):
    """Varios animes por id: /media?ids=1,5,21"""
    # TODO: separar por comas, convertir a int (si falla -> 400), poner un
    # máximo (AniList devuelve como mucho 50 por página) y llamar a get_many.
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
    # TODO: puedes reutilizar get_many([anime_id]). Lista vacía -> 404.
    # Declarar anime_id como int ya hace que "abc" responda 422 solo.
    resultados = await get_many([anime_id])
    if not resultados:
        raise HTTPException(status_code=404, detail=f"No se encontró un anime con id {anime_id}")
    return resultados[0]
