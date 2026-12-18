# Natural-language search: the main feature of the project.
from fastapi import APIRouter, HTTPException

from app.schemas import Anime, NLSearchRequest
from app.clients import gemini, anilist
router = APIRouter(tags=["anime"])


@router.post("/nl-search", response_model=list[Anime])
async def nl_search(body: NLSearchRequest):
    """From "a boy who wants to be king of the pirates" to anime details panels."""
    # Each title costs one AniList request (two if the first name finds nothing),
    # which counts towards its limit of 30 per minute.
    titles = await gemini.guess_titles(body.description, limit=5)
    results = []
    for title in titles:
        animes = await anilist.search_anime(title["romaji"], limit=1)
        if not animes and title.get("english"):
            animes = await anilist.search_anime(title["english"], limit=1)
        results.extend(animes)
    # Remove duplicates by id, keeping the order.
    seen_ids = set()
    unique_results = []
    for anime in results:
        if anime.id not in seen_ids:
            seen_ids.add(anime.id)
            unique_results.append(anime)
    return unique_results
