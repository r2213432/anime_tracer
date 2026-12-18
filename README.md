# Anime Tracer

A tool for finding anime from a description written in natural language.

There is so much anime content on the internet nowadays (edits, clips...) that I
decided to build this tool for when you forget the name of an anime, or when you
see an interesting one but cannot find its name anywhere.

* Search by title, or by description with the help of an LLM
* Personal account that stores:
  * Anime lists (favourites, pending and your own)
  * Your watching progress for each anime

## Architecture

```mermaid
flowchart LR
    A[Browser] <-->|HTTP :8080| B[Gateway - nginx]
    B -->|/| C[Frontend - SPA]
    B <-->|/api/users| D[users-api - Node.js + Express]
    B <-->|/api/anime| E[anime-api - FastAPI]
    D <--> F[(PostgreSQL)]
    E <-->|GraphQL| G[AniList]
    E <-->|REST| H[Gemini]
```

* **Gateway:** single entry point. It forwards each URL prefix to its service.
* **Frontend:** single page application served as static files.
* **users-api:** accounts, lists and progress. It is the only service that uses the database.
* **anime-api:** anime information (AniList) and natural language search (Gemini).

## Technologies

* **PostgreSQL:** database
* **Node.js + Express:** users API and database operations
* **Python + FastAPI:** anime information and the LLM call of the search tool
* **HTML5, TypeScript and Tailwind CSS:** frontend (SPA)
* **Gemini and AniList:** external APIs for natural language search and anime information
* **Docker Compose:** runs all the services together
* **nginx:** reverse proxy (gateway) and static file server
* **JWT:** authentication
* **OpenAPI:** API documentation and testing

## Getting started

### Prerequisites

* Docker and Docker Compose (this is all you need to run the project)
* A Gemini API key from [Google AI Studio](https://aistudio.google.com/)
* Optional, only to work outside Docker: Node.js 24 with pnpm, Python 3.13 and a local PostgreSQL

All the source code is in the `src/` folder; the final presentation is in `presentation/`.

### Steps

1. Clone the repository:

   ```bash
   git clone https://github.com/r2213432/anime_tracer.git
   cd anime_tracer/src
   ```

   Every command below is run from the `src/` folder.

2. Create your `.env` file (next to `compose.yaml`) and fill in the variables:

   ```bash
   cp .env.example .env
   ```

   | Variable | Description |
   |---|---|
   | `POSTGRES_USER` | Database user |
   | `POSTGRES_PASSWORD` | Database password (avoid `@ : / # ?`, it is used inside a URL) |
   | `POSTGRES_DB` | Database name |
   | `JWT_SECRET` | Secret used to sign the tokens. Generate one with `openssl rand -hex 32` |
   | `GEMINI_API_KEY` | Gemini API key. Without it, only the search by description fails |
   | `GEMINI_MODEL` | Optional. Gemini model to try first |

3. Build and start everything (Docker installs the dependencies of each service by itself):

   ```bash
   docker compose up --build
   ```

4. Open <http://localhost:8080> in your browser.

### Services that are started

| Service | Technology | What it does | Port |
|---|---|---|---|
| `gateway` | nginx | single entry point, routes by URL prefix | **8080** (public) |
| `frontend` | nginx + TypeScript SPA | static web client | internal |
| `users-api` | Node.js + Express | accounts, lists, progress | internal (3000 in development) |
| `anime-api` | Python + FastAPI | AniList and Gemini | internal |
| `db` | PostgreSQL 17 | data of `users-api` | internal (5433 in development) |

The database is created from `backend/users-api/src/db/init.sql` the first time it starts.
Optional test data: `backend/users-api/src/db/seed.sql` (see the instructions at its top).

## API documentation

The APIs are documented with OpenAPI and can be explored with Swagger UI:

* [Users API documentation](http://localhost:8080/api/users/docs/): written by hand in
  `src/backend/users-api/openapi.yaml`, which the Express server loads.
* [Anime API documentation](http://localhost:8080/api/anime/docs): generated automatically by
  FastAPI from the code.

To try a protected route of the Users API:

1. Choose the `http://localhost:8080/api/users` server in the **Servers** dropdown.
2. Call `/signup` or `/login` and copy the token from the response.
3. Press **Authorize** and paste the token.

The same from the command line:

```bash
curl -s -X POST http://localhost:8080/api/users/signup \
  -H 'Content-Type: application/json' -d '{"name":"demo_user","password":"demo12345"}'
curl -s "http://localhost:8080/api/anime/search?q=frieren"
```

## Development

Run these commands from the `src/` folder. `compose.override.yaml` is loaded automatically and exposes two extra ports:
PostgreSQL on `5433` and users-api on `3000`.

**Frontend** (needs Node.js and pnpm). To see your changes without rebuilding the image,
build once and leave both watchers running, each one in its own terminal:

```bash
cd frontend
pnpm install
pnpm build
pnpm watch       # TypeScript
pnpm watch:css   # Tailwind (second terminal)
```

Then start the project, from `src/`, adding `compose.dev.yaml`:

```bash
docker compose -f compose.yaml -f compose.override.yaml -f compose.dev.yaml up
```

**Backend.** After changing a service, rebuild it:

```bash
docker compose up -d --build users-api   # or anime-api
```

The database tables are created from `init.sql` only the first time, when the database
volume is empty.

### Running a service without Docker (optional)

```bash
# users-api (needs a local PostgreSQL; copy backend/users-api/.env.example to .env first)
cd backend/users-api && pnpm install && pnpm dev

# anime-api
cd backend/anime-api && python -m venv .venv && . .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000 --env-file ../../.env
```

## Project structure

```
anime_tracer/
├── presentation/             # final presentation
├── docs/                     # requirements, prototype presentation, diagrams
└── src/                      # all the source code
    ├── compose.yaml          # all the services
    ├── compose.override.yaml # extra ports, loaded automatically
    ├── compose.dev.yaml      # live frontend files, only for development
    ├── .env.example          # environment variables without real values
    ├── gateway/              # nginx: single entry point
    ├── backend/
    │   ├── users-api/        # Node.js + Express
    │   │   ├── openapi.yaml  # API documentation
    │   │   └── src/
    │   │       ├── routes/       # URL -> controller
    │   │       ├── controllers/  # logic of each endpoint
    │   │       ├── repositories/ # all the SQL
    │   │       ├── middleware/   # JWT verification
    │   │       ├── utils/        # shared helpers
    │   │       └── db/           # connection pool, init.sql and seed.sql
    │   └── anime-api/        # Python + FastAPI
    │       └── app/
    │           ├── routers/  # search and natural language search
    │           └── clients/  # AniList and Gemini
    └── frontend/             # SPA in TypeScript
        ├── public/           # index.html and generated files
        └── src/
            └── views/        # search, login, lists, tracking, profile
```
