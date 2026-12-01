-- services/users-api/src/db/init.sql
-- Se ejecuta UNA sola vez, al crear el volumen de Postgres.
-- Ya estamos conectados a la base definida en POSTGRES_DB, así que
-- no hace falta (ni conviene) un CREATE DATABASE.

CREATE TYPE list_type AS ENUM ('pending', 'favourite', 'custom');
CREATE TYPE watch_status AS ENUM ('watching', 'completed', 'paused', 'dropped');

CREATE TABLE users (
  id            INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name          VARCHAR(30)  NOT NULL,
  password_hash VARCHAR(200) NOT NULL,
  avatar_url    VARCHAR(200),
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- Nombre de usuario único sin distinguir mayúsculas ("Ana" y "ana" son el mismo)
CREATE UNIQUE INDEX users_name_lower_idx ON users (lower(name));

CREATE TABLE user_list (
  id      INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id INT         NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  type    list_type   NOT NULL DEFAULT 'custom',
  name    VARCHAR(50) NOT NULL,
  UNIQUE (user_id, name)
);

-- Como mucho una lista 'pending' y una 'favourite' por usuario
-- (las 'custom' pueden ser todas las que quiera)
CREATE UNIQUE INDEX user_list_system_idx
  ON user_list (user_id, type) WHERE type <> 'custom';

-- TODO (Fase 1, opcional): el diagrama de la presentación tiene media_type en
-- ListItem (anime o manga). Si vas a permitir mangas en las listas:
--   1. CREATE TYPE media_type AS ENUM ('anime', 'manga');  (arriba, con los otros)
--   2. Añade aquí:  media_type media_type NOT NULL DEFAULT 'anime',
-- Si solo vas a trabajar con anime, bórralo también del diagrama.
-- RECUERDA: este archivo solo se ejecuta con el volumen vacío. Tras cambiarlo:
--   docker compose down -v && docker compose up --build   (borra los datos)
CREATE TABLE list_item (
  id         INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  list_id    INT         NOT NULL REFERENCES user_list (id) ON DELETE CASCADE,
  anilist_id INT         NOT NULL,   -- id de AniList, sin FK porque es externo
  added_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (list_id, anilist_id)       -- un anime no se repite en la misma lista
);

CREATE TABLE user_anime_progress (
  id               INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id          INT          NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  anilist_id       INT          NOT NULL,
  episodes_watched INT          NOT NULL DEFAULT 0 CHECK (episodes_watched >= 0),
  status           watch_status NOT NULL DEFAULT 'watching',
  updated_at       TIMESTAMPTZ  NOT NULL DEFAULT now(),
  UNIQUE (user_id, anilist_id)       -- una sola fila de progreso por usuario y anime
);