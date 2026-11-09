# ANIME TRACER
Project for searching anime based on descriptions in natural language 
## POSTGREsql for the database 
## Backend
1. Node.js + Express for the conexion and the CRUD with the database
2. FastApi for the microservice access, includes a API for information about anime and LLM API call for the searching tool
## Frontend
* HTML5/CSS3 for the frontend 
* Tailwind use for the css implementation 
* SPA, all the frontend will load at firts and then it will save the estates 
## External API
* LLM, gemini will be used for the natural language search 
* Tenrai/AniList for the anime/manga information
## Estructura de proyecto planeada
    anime-tracer/
    ├── compose.yaml
    ├── .env.example            # variables sin valores reales (el .env va en .gitignore)
    ├── .gitignore
    ├── README.md               # cómo arrancar todo y diagrama de arquitectura
    │
    ├── gateway/                # punto de entrada único
    │   ├── Dockerfile
    │   └── nginx.conf          # o un pequeño Express con http-proxy-middleware
    │
    ├── services/
    │   ├── users-api/          # Node.js + Express + PostgreSQL
    │   │   ├── Dockerfile
    │   │   ├── package.json
    │   │   ├── openapi.yaml
    │   │   └── src/
    │   │       ├── index.js            # arranque del servidor
    │   │       ├── app.js              # configuración de Express
    │   │       ├── config.js           # lectura de variables de entorno
    │   │       ├── db/
    │   │       │   ├── pool.js         # el Pool de pg, creado una vez
    │   │       │   └── init.sql        # tablas
    │   │       ├── routes/             # auth.routes.js, lists.routes.js...
    │   │       ├── controllers/        # lógica de cada endpoint
    │   │       ├── repositories/       # todo el SQL vive aquí
    │   │       └── middleware/         # verificación de JWT, errores
    │   │
    │   └── anime-api/          # Python + FastAPI (AniList y Gemini)
    │       ├── Dockerfile
    │       ├── requirements.txt
    │       └── app/
    │           ├── main.py
    │           ├── config.py
    │           ├── routers/            # search.py, nl_search.py
    │           ├── clients/            # anilist.py, gemini.py
    │           ├── schemas/            # modelos Pydantic
    │           └── cache.py
    │
    ├── frontend/               # SPA en TypeScript
    │   ├── Dockerfile          # o se sirve desde el gateway
    │   ├── package.json
    │   ├── tsconfig.json
    │   ├── index.html
    │   └── src/
    │       ├── main.ts
    │       ├── router.ts       # rutas de la SPA
    │       ├── api/            # funciones fetch hacia el gateway
    │       ├── views/          # búsqueda, listas, ficha, login
    │       ├── components/
    │       └── styles/
    │
    └── docs/
        ├── presentacion.pptx
        └── arquitectura.png

### Pequeñas notas:
Implementar en este orden:
- users.repository.js (el SQL)
- auth.controller.js (validación, hash, firma del JWT)
- auth.middleware.js (verificación para el futuro)
- frontend/src/auth.ts (fetch + localStorage)