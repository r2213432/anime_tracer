# AniList client: the ONLY code that knows how to talk to its GraphQL API.
# The routers call these functions and receive Anime objects.
import html
import json
import re
import time

from app.schemas import Anime
import httpx
from fastapi import HTTPException

ANILIST_URL = "https://graphql.anilist.co"

# In-memory cache of AniList answers, to stay far below its limit (30 requests
# per minute). It lives in this process only: it is lost when the container
# restarts and it is not shared between replicas.
CACHE_TTL_SECONDS = 15 * 60
CACHE_MAX_ENTRIES = 500
_cache: dict[str, tuple[float, dict]] = {}


def _cache_get(key: str) -> dict | None:
    entry = _cache.get(key)
    if entry is None:
        return None
    stored_at, data = entry
    if time.monotonic() - stored_at > CACHE_TTL_SECONDS:
        del _cache[key]
        return None
    return data


def _cache_set(key: str, data: dict) -> None:
    if len(_cache) >= CACHE_MAX_ENTRIES:
        # Dicts keep insertion order: the first key is the oldest entry.
        del _cache[next(iter(_cache))]
    _cache[key] = (time.monotonic(), data)


async def _query(query: str, variables: dict) -> dict:
    """Send a query and return the contents of "data".

    Successful answers are cached; errors are never cached.
    """
    key = query + json.dumps(variables, sort_keys=True)
    cached = _cache_get(key)
    if cached is not None:
        return cached
    async with httpx.AsyncClient(timeout=10) as client:
        try:
            res = await client.post(ANILIST_URL, json={"query": query, "variables": variables})
            res.raise_for_status()
            data = res.json()["data"]
            _cache_set(key, data)
            return data
        except httpx.HTTPStatusError as e:
            if e.response.status_code == 429:
                raise HTTPException(status_code=429, detail="AniList request limit exceeded")
            else:
                raise HTTPException(status_code=502, detail="Error communicating with AniList")
        except httpx.HTTPError:
            raise HTTPException(status_code=502, detail="Error communicating with AniList")


def _strip_html(text: str | None) -> str | None:
    """Turn the AniList description (which has HTML) into plain text."""
    if text is None:
        return None
    # 1. <br> and <br/> are line breaks. The \n? swallows the newline AniList
    #    usually puts right after, so it is not doubled.
    text = re.sub(r"<br\s*/?>\n?", "\n", text)
    # 2. Drop all other tags (<i>, </b>...). A letter is required after the
    #    "<" so that things like "1 < 2" are not deleted.
    text = re.sub(r"</?[a-zA-Z][^>]*>", "", text)
    # 3. Entities: &amp; -> &, &quot; -> ". This runs after step 2, so the
    #    result may contain "<": the frontend must use textContent.
    text = html.unescape(text)
    # 4. At most one blank line in a row.
    return re.sub(r"\n{3,}", "\n\n", text).strip()


def _to_anime(media: dict) -> Anime:
    """Translate an AniList item into the Anime model.

    title.english is often missing, so romaji is the fallback.
    """
    return Anime(
        id=media["id"],
        title=media["title"]["english"] or media["title"]["romaji"],
        image=media["coverImage"]["large"],
        description=_strip_html(media.get("description")),
        status=media.get("status"),
        episodes=media.get("episodes"),
        score=media.get("averageScore"),
        season=media.get("season") + " " + str(media.get("seasonYear")) if media.get("season") and media.get("seasonYear") else None
    )


async def search_anime(text: str, limit: int = 20) -> list[Anime]:
    """Search by text."""
    query = """
    query ($search: String, $perPage: Int) {
        Page(perPage: $perPage) {
            media(search: $search, type: ANIME, sort: SEARCH_MATCH, isAdult: false) {
                id
                title { romaji english }
                coverImage { large }
                description(asHtml: false)
                status
                episodes
                averageScore
                season
                seasonYear
            }
        }
    }
    """
    variables = {"search": text, "perPage": limit}
    data = await _query(query, variables)
    media_list = data["Page"]["media"]
    results = []
    for media in media_list:
        anime = _to_anime(media)
        results.append(anime)
    return results


async def get_many(ids: list[int]) -> list[Anime]:
    """Several anime in ONE single request (to display lists and progress).

    If ids is empty, return [] without calling AniList.
    """
    if not ids:
        return []

    query = """
    query ($ids: [Int!]!, $perPage: Int) {
        Page(perPage: $perPage) {
            media(id_in: $ids, type: ANIME, isAdult: false) {
                id
                title { romaji english }
                coverImage { large }
                description(asHtml: false)
                status
                episodes
                averageScore
                season
                seasonYear
            }
        }
    }
    """
    variables = {"ids": ids, "perPage": len(ids)}
    data = await _query(query, variables)
    media_list = data["Page"]["media"]
    return [_to_anime(media) for media in media_list]
