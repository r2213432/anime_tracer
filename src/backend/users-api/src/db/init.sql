-- Runs only once, when the Postgres volume is created. We are already connected
-- to the POSTGRES_DB database, so no CREATE DATABASE is needed.

CREATE TYPE list_type AS ENUM ('pending', 'favourite', 'custom');
CREATE TYPE watch_status AS ENUM ('watching', 'completed', 'paused', 'dropped');

CREATE TABLE users (
  id            INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name          VARCHAR(30)  NOT NULL,
  password_hash VARCHAR(200) NOT NULL,
  avatar_url    VARCHAR(200),
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- Case-insensitive unique user name ("Ana" and "ana" are the same)
CREATE UNIQUE INDEX users_name_lower_idx ON users (lower(name));

CREATE TABLE user_list (
  id      INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id INT         NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  type    list_type   NOT NULL DEFAULT 'custom',
  name    VARCHAR(50) NOT NULL,
  UNIQUE (user_id, name)
);

-- At most one 'pending' and one 'favourite' list per user
-- ('custom' lists are unlimited)
CREATE UNIQUE INDEX user_list_system_idx
  ON user_list (user_id, type) WHERE type <> 'custom';

CREATE TABLE list_item (
  id         INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  list_id    INT         NOT NULL REFERENCES user_list (id) ON DELETE CASCADE,
  anilist_id INT         NOT NULL,   -- AniList id, no FK because it is external
  added_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (list_id, anilist_id)       -- an anime appears once per list
);

CREATE TABLE user_anime_progress (
  id               INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id          INT          NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  anilist_id       INT          NOT NULL,
  episodes_watched INT          NOT NULL DEFAULT 0 CHECK (episodes_watched >= 0),
  status           watch_status NOT NULL DEFAULT 'watching',
  updated_at       TIMESTAMPTZ  NOT NULL DEFAULT now(),
  UNIQUE (user_id, anilist_id)       -- one progress row per user and anime
);