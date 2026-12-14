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

* Docker and Docker Compose
* A Gemini API key from [Google AI Studio](https://aistudio.google.com/)

### Steps

1. Clone the repository:

   ```bash
   git clone https://github.com/r2213432/anime_tracer.git
   cd anime_tracer
   ```

2. Create your `.env` file and fill in the variables:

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

3. Build and start everything:

   ```bash
   docker compose up --build
   ```

4. Open <http://localhost:8080> in your browser.

## API documentation

The APIs are documented with OpenAPI and can be explored with Swagger UI:

* [Users API documentation](http://localhost:8080/api/users/docs/): written by hand in
  `backend/users-api/openapi.yaml`, which the Express server loads.
* [Anime API documentation](http://localhost:8080/api/anime/docs): generated automatically by
  FastAPI from the code.

To try a protected route of the Users API:

1. Choose the `http://localhost:8080/api/users` server in the **Servers** dropdown.
2. Call `/signup` or `/login` and copy the token from the response.
3. Press **Authorize** and paste the token.

## Development

`compose.override.yaml` is loaded automatically and exposes two extra ports:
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

Then start the project, from the root folder, adding `compose.dev.yaml`:

```bash
docker compose -f compose.yaml -f compose.override.yaml -f compose.dev.yaml up
```

**Backend.** After changing a service, rebuild it:

```bash
docker compose up -d --build users-api   # or anime-api
```

The database tables are created from `init.sql` only the first time, when the database
volume is empty.

## Project structure

```
anime_tracer/
├── compose.yaml              # all the services
├── compose.override.yaml     # extra ports, loaded automatically
├── compose.dev.yaml          # live frontend files, only for development
├── .env.example              # environment variables without real values
├── gateway/                  # nginx: single entry point
├── backend/
│   ├── users-api/            # Node.js + Express
│   │   ├── openapi.yaml      # API documentation
│   │   └── src/
│   │       ├── routes/       # URL -> controller
│   │       ├── controllers/  # logic of each endpoint
│   │       ├── repositories/ # all the SQL
│   │       ├── middleware/   # JWT verification
│   │       ├── utils/        # shared helpers
│   │       └── db/           # connection pool, init.sql and seed.sql
│   └── anime-api/            # Python + FastAPI
│       └── app/
│           ├── routers/      # search and natural language search
│           └── clients/      # AniList and Gemini
├── frontend/                 # SPA in TypeScript
│   ├── public/               # index.html and generated files
│   └── src/
│       └── views/            # search, login, lists, tracking
└── docs/                     # requirements, prototype presentation, diagrams
```
