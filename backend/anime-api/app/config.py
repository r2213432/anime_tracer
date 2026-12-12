# Configuración: el ÚNICO sitio que lee variables de entorno (igual que
# config.js en users-api).
#
# Qué necesitarás:
#   GEMINI_API_KEY  obligatoria solo para /nl-search
#   GEMINI_MODEL    opcional; nombre del modelo, con un valor por defecto.
#                   Mira en Google AI Studio cuál está disponible en tu cuenta.
#   JWT_SECRET      solo si proteges rutas (el mismo que users-api)
#
# Pasos sugeridos:
#   1. import os, y leer con os.getenv("NOMBRE", valor_por_defecto).
#   2. Exponer los valores como constantes del módulo.
#   3. Decide qué pasa si falta GEMINI_API_KEY: en users-api el servicio no
#      arranca; aquí quizá prefieras que la búsqueda normal funcione y que solo
#      /nl-search responda 503.
# Si añades variables nuevas, pásalas también en compose.yaml.
