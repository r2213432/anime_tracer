# Modelos Pydantic: definen la forma de lo que entra y sale de la API.
# FastAPI los usa para validar y para generar /docs.
#
# Idea: el frontend NO debe depender de la forma de AniList. Aquí defines tu
# propio formato, y clients/anilist.py traduce de uno a otro.
from pydantic import BaseModel, ConfigDict, Field



class Anime(BaseModel):
    id: int
    # TODO: añade los campos que pinta tu boceto: título, imagen, descripción,
    # estado, episodios, puntuación y temporada.
    #   - Lo que AniList puede devolver como null se declara "str | None = None"
    #     (o "int | None = None"). Pasa con episodes, el título en inglés, la
    #     temporada, la puntuación y la descripción.
    titulo: str
    imagen: str
    descripcion: str | None = None
    estado: str | None = None
    episodios: int | None = None
    puntuacion: int | None = None
    temporada: str | None = None


class NLSearchRequest(BaseModel):
    description: str = Field(..., min_length=10, max_length=500)
    model_config = ConfigDict(str_strip_whitespace=True)
    # TODO: limita la longitud con Field(min_length=..., max_length=...).
    # Sin máximo, cualquiera puede mandarte textos enormes a Gemini.
