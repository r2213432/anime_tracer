# Cliente de Gemini: convierte una descripción en lenguaje natural en posibles
# títulos de anime. NO devuelve los datos del anime: eso lo hace AniList, así
# un título inventado por el modelo simplemente no encuentra resultados.
#
# API REST (con httpx, no hace falta ninguna librería nueva):
#   POST https://generativelanguage.googleapis.com/v1beta/models/{modelo}:generateContent
#   Cabecera: x-goog-api-key: <tu clave>   (no la pongas en la URL: sale en logs)
#   Body: { "contents": [ { "parts": [ { "text": "<prompt>" } ] } ],
#           "generationConfig": { "responseMimeType": "application/json" } }
#   El texto de la respuesta está en
#   ["candidates"][0]["content"]["parts"][0]["text"]
import httpx
from app.config import GEMINI_API_KEY, GEMINI_MODELS
from fastapi import HTTPException
import json
import logging

logger = logging.getLogger(__name__)

async def guess_titles(description: str, limit: int = 5) -> list[str]:
   """Devuelve hasta `limit` títulos que encajan con la descripción."""
   if not GEMINI_API_KEY:
      raise HTTPException(status_code=503, detail="Falta la clave GEMINI_API_KEY")
   prompt = f"Eres un experto en anime. Dado un texto descriptivo, devuelve SOLO un array JSON de títulos de anime en romaji que encajen con la descripción, el más probable primero, hasta {limit} titulos. No añadas nada más, ni explicaciones, ni comillas, ni texto adicional. Solo el array JSON.Descripción: \n{description}"
   headers = {"x-goog-api-key": GEMINI_API_KEY}

   # Se prueban los modelos en orden. Se pasa al siguiente si el fallo es
   # pasajero (sin cuota, saturado, caído o demasiado lento). Un error como una
   # clave mala sale directamente. El timeout es corto porque se acumula.
   async with httpx.AsyncClient(timeout=12) as client:
      for model, esfuerzo in GEMINI_MODELS.items():
         url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
         generation_config = {"responseMimeType": "application/json"}
         if esfuerzo:
            generation_config["thinkingConfig"] = {"thinkingLevel": esfuerzo}
         body = {
            "contents": [{"parts": [{"text": prompt}]}],
            "generationConfig": generation_config,
         }
         try:
            res = await client.post(url, headers=headers, json=body)
            res.raise_for_status()
            text = res.json()["candidates"][0]["content"]["parts"][0]["text"]
            titles = json.loads(text)
            if not isinstance(titles, list) or not all(isinstance(t, str) for t in titles):
               raise ValueError("La respuesta no es una lista de strings")
            return titles[:limit]
         except httpx.HTTPStatusError as e:
            logger.warning("Gemini: %s respondió %s", model, e.response.status_code)
            if e.response.status_code in (429, 500, 502, 503, 504):
               continue
            raise HTTPException(status_code=502, detail="Error al comunicarse con Gemini")
         except httpx.TimeoutException:
            logger.warning("Gemini: %s tardó demasiado", model)
            continue
         except (KeyError, IndexError, ValueError) as e:
            logger.warning("Gemini: respuesta inesperada de %s: %r", model, e)
            raise HTTPException(status_code=502, detail="Respuesta inesperada de Gemini")
         except httpx.HTTPError as e:
            logger.warning("Gemini: no se pudo conectar con %s: %r", model, e)
            raise HTTPException(status_code=502, detail="Error al comunicarse con Gemini")

   # Aquí solo se llega si ningún modelo estaba disponible.
   raise HTTPException(status_code=503, detail="Gemini no está disponible ahora, prueba en un rato")
