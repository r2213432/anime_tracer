# Gemini client: turns a natural-language description into possible anime
# titles. It does NOT return anime data: AniList does that, so a title made up
# by the model simply finds no results.
import httpx
from app.config import GEMINI_API_KEY, GEMINI_MODELS
from fastapi import HTTPException
import json
import logging

logger = logging.getLogger(__name__)

async def guess_titles(description: str, limit: int = 5) -> list[dict[str, str]]:
   """Return up to `limit` guesses, each one {"romaji": ..., "english": ...}.

   Models often get one of the two names slightly wrong, so the caller has a
   second one to search with.
   """
   if not GEMINI_API_KEY:
      raise HTTPException(status_code=503, detail="The GEMINI_API_KEY is missing")
   prompt = f"You are an anime expert. Given a descriptive text, which may be written in any language, return ONLY a JSON array of up to {limit} anime that match the description, the most likely first. Each element is an object with two strings: \"romaji\" (the Japanese title in romaji) and \"english\" (the official English title, or an empty string if there is none). Do not add anything else: no explanations, no additional text. Description: \n{description}"
   headers = {"x-goog-api-key": GEMINI_API_KEY}

   # Models are tried in order, moving to the next one if the failure is
   # temporary (out of quota, overloaded, down or too slow). An error such as a
   # bad key is raised right away. The timeout is short because it adds up.
   async with httpx.AsyncClient(timeout=12) as client:
      for model, effort in GEMINI_MODELS.items():
         url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
         generation_config = {"responseMimeType": "application/json"}
         if effort:
            generation_config["thinkingConfig"] = {"thinkingLevel": effort}
         body = {
            "contents": [{"parts": [{"text": prompt}]}],
            "generationConfig": generation_config,
         }
         try:
            res = await client.post(url, headers=headers, json=body)
            res.raise_for_status()
            text = res.json()["candidates"][0]["content"]["parts"][0]["text"]
            titles = json.loads(text)
            if not isinstance(titles, list) or not all(
               isinstance(t, dict) and isinstance(t.get("romaji"), str) for t in titles
            ):
               raise ValueError("The response is not a list of titles")
            return titles[:limit]
         except httpx.HTTPStatusError as e:
            logger.warning("Gemini: %s responded %s", model, e.response.status_code)
            if e.response.status_code in (429, 500, 502, 503, 504):
               continue
            raise HTTPException(status_code=502, detail="Error communicating with Gemini")
         except httpx.TimeoutException:
            logger.warning("Gemini: %s took too long", model)
            continue
         except (KeyError, IndexError, ValueError) as e:
            logger.warning("Gemini: unexpected response from %s: %r", model, e)
            raise HTTPException(status_code=502, detail="Unexpected response from Gemini")
         except httpx.HTTPError as e:
            logger.warning("Gemini: could not connect to %s: %r", model, e)
            raise HTTPException(status_code=502, detail="Error communicating with Gemini")

   # Only reached if no model was available.
   raise HTTPException(status_code=503, detail="Gemini is not available right now, try again later")
