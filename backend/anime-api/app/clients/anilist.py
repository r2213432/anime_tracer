# AniList client: the ONLY code that knows how to talk to its GraphQL API.
# The routers call these functions and receive Anime objects.
import html
import re

from app.schemas import Anime
import httpx
from fastapi import HTTPException

ANILIST_URL = "https://graphql.anilist.co"


async def _query(query: str, variables: dict) -> dict:
    """Send a query and return the contents of "data"."""
    async with httpx.AsyncClient(timeout=10) as client:
        try:
            res = await client.post(ANILIST_URL, json={"query": query, "variables": variables})
            res.raise_for_status()
            return res.json()["data"]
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
