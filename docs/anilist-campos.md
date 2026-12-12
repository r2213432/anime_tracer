# Campos de AniList que usa Anime Tracer

Comprobado contra la API (`https://graphql.anilist.co`) el 12 de diciembre de 2026
con tres casos: *One Piece* (21, en emisión), *Frieren* (154587, terminado) y
*THE ONE PIECE* (171630, sin estrenar).

Los campos se piden dentro de `media(...) { }` en la consulta GraphQL. Solo
llegan los que pidas.

## Campos principales (los de tu boceto)

| Para pintar | Campo en AniList | Tipo | ¿Puede ser null? | Ejemplo |
|---|---|---|---|---|
| Identificador | `id` | entero | no | `154587` |
| Nombre | `title { romaji english }` | texto | `english` sí | `"Sousou no Frieren"` / `"Frieren: Beyond Journey’s End"` |
| Imagen | `coverImage { large extraLarge }` | URL | trátalo como posible | ver nota |
| Descripción | `description(asHtml: false)` | texto | sí | ver nota |
| Estado | `status` | texto fijo | trátalo como posible | `"FINISHED"` |
| Episodios | `episodes` | entero | **sí** (One Piece) | `28` |
| Puntuación | `averageScore` | entero de 0 a 100 | **sí** (sin estrenar) | `90` |
| Temporada | `season` y `seasonYear` | texto fijo y entero | sí | `"FALL"`, `2023` |

## Extras útiles (opcionales)

| Campo | Para qué | Ejemplo |
|---|---|---|
| `format` | Distinguir serie, película, ONA... | `"TV"` |
| `genres` | Etiquetas en la ficha (lista de textos) | `["Adventure", "Drama", "Fantasy"]` |
| `siteUrl` | Enlace "ver en AniList" | `"https://anilist.co/anime/154587"` |
| `studios(isMain: true) { nodes { name } }` | Estudio; viene anidado | `MADHOUSE` |
| `nextAiringEpisode { episode airingAt }` | Próximo episodio; `null` si no está en emisión | `episode: 1181` |

## Valores fijos

- `status`: `FINISHED`, `RELEASING`, `NOT_YET_RELEASED`, `CANCELLED`, `HIATUS`.
  No confundir con el estado de **tu** progreso (`watching`, `completed`...).
- `season`: `WINTER`, `SPRING`, `SUMMER`, `FALL`.

## Notas

- **Imagen:** `coverImage.large` devuelve en realidad el tamaño mediano (la URL
  contiene `/medium/`). Sirve para la lista de resultados; para la ficha usa
  `extraLarge`.
- **Descripción:** aun con `asHtml: false` llegan etiquetas como `<i>` y `<br>`.
  Límpialas en `anime-api` o en el frontend, pero **no** las metas con
  `innerHTML` (riesgo de XSS).
- **Puntuación:** es sobre 100. Para mostrarla sobre 10, divide entre 10.
- **`idMal`** es el id en MyAnimeList (Frieren: `52991`, distinto de `154587`).
  No lo necesitas: la base de datos guarda el `id` de AniList.
- **Filtros:** `type: ANIME` para excluir manga e `isAdult: false` para excluir
  contenido adulto.
