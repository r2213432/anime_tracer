# Cliente de AniList: lo ÚNICO que sabe hablar con su API GraphQL.
# Los routers llaman a estas funciones y reciben objetos Anime.
#
# GraphQL: siempre es un POST a ANILIST_URL con un JSON
#   { "query": "<texto de la consulta>", "variables": { ... } }
# y la respuesta llega en  respuesta["data"].
# Puedes probar consultas en https://studio.apollographql.com/sandbox apuntando
# a la URL de AniList.
#
# Forma de la consulta de búsqueda:
#   query ($search: String, $perPage: Int) {
#     Page(perPage: $perPage) {
#       media(search: $search, type: ANIME, sort: SEARCH_MATCH, isAdult: false) {
#         id  title { romaji english }  coverImage { large }
#         ...añade aquí el resto de campos de tu modelo Anime
#       }
#     }
#   }
# Para buscar varios por id, en media(...) se usa  id_in: $ids  (tipo [Int]).
# La descripción trae HTML: pide  description(asHtml: false)  y aun así puede
# venir con etiquetas como <br>.
import html
import re

from app.schemas import Anime
import httpx
from fastapi import HTTPException

ANILIST_URL = "https://graphql.anilist.co"


async def _query(query: str, variables: dict) -> dict:
    """Envía una consulta y devuelve el contenido de "data".

    Pasos:
      1. async with httpx.AsyncClient(timeout=10) as client:
             res = await client.post(ANILIST_URL, json={...})
      2. Si res.status_code == 429 -> has superado el límite. Lanza un
         HTTPException 429 (o 503) con un mensaje claro.
      3. Si hay otro error, o no se puede conectar (httpx.HTTPError)
         -> HTTPException 502 ("falló un servicio externo").
      4. Devolver res.json()["data"].
    """
    async with httpx.AsyncClient(timeout=10) as client:
        try:
            res = await client.post(ANILIST_URL, json={"query": query, "variables": variables})
            res.raise_for_status()
            return res.json()["data"]
        except httpx.HTTPStatusError as e:
            if e.response.status_code == 429:
                raise HTTPException(status_code=429, detail="Límite de peticiones a AniList superado")
            else:
                raise HTTPException(status_code=502, detail="Error al comunicarse con AniList")
        except httpx.HTTPError:
            raise HTTPException(status_code=502, detail="Error al comunicarse con AniList")


def _limpiar_html(texto: str | None) -> str | None:
    """Convierte la descripción de AniList (con HTML) en texto plano."""
    if texto is None:
        return None
    # 1. <br> y <br/> son saltos de línea. El \n? se traga el salto que AniList
    #    suele poner justo detrás, para no duplicarlo.
    texto = re.sub(r"<br\s*/?>\n?", "\n", texto)
    # 2. Fuera el resto de etiquetas (<i>, </b>...). Se exige una letra tras el
    #    "<" para no borrar cosas como "1 < 2".
    texto = re.sub(r"</?[a-zA-Z][^>]*>", "", texto)
    # 3. Entidades: &amp; -> &, &quot; -> ". Va después del paso 2, así que el
    #    resultado puede contener "<": el frontend debe usar textContent.
    texto = html.unescape(texto)
    # 4. Como mucho una línea en blanco seguida.
    return re.sub(r"\n{3,}", "\n\n", texto).strip()


def _to_anime(media: dict) -> Anime:
    """Traduce un elemento de AniList a tu modelo Anime.

    title.english falta a menudo: usa romaji como respaldo.
    """
    return Anime(
        id=media["id"],
        titulo=media["title"]["english"] or media["title"]["romaji"],
        imagen=media["coverImage"]["large"],
        descripcion=_limpiar_html(media.get("description")),
        estado=media.get("status"),
        episodios=media.get("episodes"),
        puntuacion=media.get("averageScore"),
        temporada=media.get("season") + " " + str(media.get("seasonYear")) if media.get("season") and media.get("seasonYear") else None
    )


async def search_anime(text: str, limit: int = 10) -> list[Anime]:
    """Busca por texto. Usa _query y _to_anime."""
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
    resultado = []
    for media in media_list:
        anime = _to_anime(media)
        resultado.append(anime)
    return resultado


async def get_many(ids: list[int]) -> list[Anime]:
    """Varios animes en UNA sola petición (para pintar listas y progreso).

    Si ids está vacío, devuelve [] sin llamar a AniList.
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
