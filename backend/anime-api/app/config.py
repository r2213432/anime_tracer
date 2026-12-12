# Configuración: el ÚNICO sitio que lee variables de entorno (igual que
# config.js en users-api).
#
# Qué necesitarás:
#   GEMINI_API_KEY  obligatoria solo para /nl-search
#   GEMINI_MODEL    opcional; nombre del modelo, con un valor por defecto.
#                   Mira cuáles tiene tu cuenta (usa los que admitan
#                   generateContent; a día 12/12/2026, "gemini-3.8-flash"):
#                     curl -H "x-goog-api-key: TU_CLAVE" \
#                       https://generativelanguage.googleapis.com/v1beta/models
#   JWT_SECRET      solo si proteges rutas (el mismo que users-api) 
#
# Pasos sugeridos:
#   1. import os, y leer con os.getenv("NOMBRE", valor_por_defecto).
#   2. Exponer los valores como constantes del módulo.
#   3. Decide qué pasa si falta GEMINI_API_KEY: en users-api el servicio no
#      arranca; aquí quizá prefieras que la búsqueda normal funcione y que solo
#      /nl-search responda 503.
# Si añades variables nuevas, pásalas también en compose.yaml.
import os

# Si falta GEMINI_API_KEY, /nl-search responderá 503. La búsqueda normal sigue funcionando.
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")

# Modelos en orden de preferencia: si uno está sin cuota o saturado, gemini.py
# prueba el siguiente. El valor es el esfuerzo de razonamiento (None = el que
# traiga el modelo por defecto; el lite ya piensa poco).
GEMINI_MODELS = {
    "gemini-3.6-flash": "low",
    "gemini-3.5-flash": "low",
    "gemini-3.5-flash-lite": None,
}
# GEMINI_MODEL (opcional) pone un modelo delante de todos.
_preferido = os.getenv("GEMINI_MODEL")
if _preferido:
    GEMINI_MODELS = {_preferido: GEMINI_MODELS.get(_preferido), **GEMINI_MODELS}

JWT_SECRET = os.getenv("JWT_SECRET")
