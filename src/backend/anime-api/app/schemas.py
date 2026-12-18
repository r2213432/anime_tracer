# Pydantic models: they define the shape of what goes in and out of the API.
# FastAPI uses them to validate and to generate /docs.
#
# The frontend must NOT depend on AniList's shape: this is our own format, and
# clients/anilist.py translates from one to the other.
from pydantic import BaseModel, ConfigDict, Field



class Anime(BaseModel):
    id: int
    # Whatever AniList may return as null is optional here.
    title: str
    image: str
    description: str | None = None
    status: str | None = None
    episodes: int | None = None
    score: int | None = None
    season: str | None = None


class NLSearchRequest(BaseModel):
    # Capped so that nobody can send huge texts to Gemini.
    description: str = Field(..., min_length=10, max_length=500)
    model_config = ConfigDict(str_strip_whitespace=True)
