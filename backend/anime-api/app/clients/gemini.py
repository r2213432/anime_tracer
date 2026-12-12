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


async def guess_titles(description: str, limit: int = 5) -> list[str]:
    """Devuelve hasta `limit` títulos que encajan con la descripción.

    Pasos:
      1. Escribir el prompt: pide SOLO un array JSON de títulos en romaji, el
         más probable primero. Separa claramente tus instrucciones del texto
         del usuario (puede intentar darle órdenes al modelo).
      2. Llamar a la API con un timeout generoso (unos 20 s).
      3. json.loads del texto y comprobar que es una lista de strings: nunca
         des por hecho que el modelo obedeció.
      4. Si algo falla -> HTTPException 502.
    """
    raise NotImplementedError  # TODO
