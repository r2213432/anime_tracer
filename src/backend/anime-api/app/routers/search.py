# Normal search and details panel. Each function validates the input, calls the
# AniList client and returns Anime models.
from fastapi import APIRouter, HTTPException, Query, Path

from app.schemas import Anime
from app.clients.anilist import get_many, search_anime

router = APIRouter(tags=["anime"])
MAX_ID=2_147_483_647  # AniList GraphQL limit

@router.get("/search", response_model=list[Anime])
async def search(q: str = Query(..., min_length=1, max_length=50)):
    """Search anime by title."""
    query = q.strip()
    if not query:
        raise HTTPException(status_code=400, detail="The q parameter cannot be empty")
    results = await search_anime(query)
    return results


@router.get("/media", response_model=list[Anime])
async def media_by_ids(ids: str):
    """Several anime by id: /media?ids=1,5,21"""
    id_strings = ids.split(",")
    try:
        id_list = []
        for id_str in id_strings:
            id_int = int(id_str)
            if id_int < 1:
                raise ValueError
            if id_int > MAX_ID:
                raise HTTPException(status_code=400, detail=f"Id {id_int} is too large (max {MAX_ID})")
            id_list.append(id_int)
    except ValueError:
        raise HTTPException(status_code=400, detail="All ids must be integers")
    max_ids = 50
    if len(id_list) > max_ids:
        raise HTTPException(status_code=400, detail=f"Cannot request more than {max_ids} ids at once")
    results = await get_many(id_list)
    # No matches returns [] with 200, not a 404: the frontend shows its own "no results" message.
    return results


@router.get("/media/{anime_id}", response_model=Anime)
async def media_detail(anime_id: int = Path(..., ge=1, le=MAX_ID)):
    """Details panel of an anime."""
    results = await get_many([anime_id])
    if not results:
        raise HTTPException(status_code=404, detail=f"No anime found with id {anime_id}")
    return results[0]
