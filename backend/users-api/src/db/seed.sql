-- backend/users-api/src/db/seed.sql
-- Test data for development. Do NOT use in production.
--
-- Safe to run repeatedly: it first deletes everything and resets the ids, so it
-- always leaves the database in the same state.
--
-- How to run it (from the repository root, with db up):
--   docker compose exec -T db sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"' < backend/users-api/src/db/seed.sql
--
-- Users (password for all of them: 12345678)
--   ana   -> has lists, items and progress
--   luis  -> has his own lists: use him as "the other user" to check that ana
--            cannot see or touch them (must return 404)
--   empty -> no lists or progress: to test empty responses ([])
--
-- The anilist_id values are real AniList anime:
--   20 Naruto · 21 One Piece · 1535 Death Note · 5114 Fullmetal Alchemist: Brotherhood
--   16498 Attack on Titan · 97940 Black Clover · 101922 Demon Slayer
--   113415 Jujutsu Kaisen · 140960 Spy x Family · 154587 Frieren

BEGIN;

-- Empty all tables and reset the id counters (ana will be id 1...).
-- CASCADE because the other tables depend on users.
TRUNCATE users, user_list, list_item, user_anime_progress RESTART IDENTITY CASCADE;

-- ---------- Users ----------
-- bcrypt hash (cost 10) of "12345678", shared by all three.
INSERT INTO users (name, password_hash, avatar_url) VALUES
  ('ana',   '$2b$10$4kJ0WIfBizj6Ohrk31AcjeIKnFaF8NlFP3liNp.Szt3OaHQ3a8ZRq', NULL),
  ('luis',  '$2b$10$4kJ0WIfBizj6Ohrk31AcjeIKnFaF8NlFP3liNp.Szt3OaHQ3a8ZRq', NULL),
  ('empty', '$2b$10$4kJ0WIfBizj6Ohrk31AcjeIKnFaF8NlFP3liNp.Szt3OaHQ3a8ZRq', NULL);

-- ---------- Lists ----------
-- Ids are looked up by user name instead of hard-coding 1, 2, 3.
INSERT INTO user_list (user_id, type, name)
SELECT u.id, l.type::list_type, l.name
FROM users u
JOIN (VALUES
  ('ana',  'pending',   'Pending'),
  ('ana',  'favourite', 'Favourites'),
  ('ana',  'custom',    'To watch with friends'),
  ('ana',  'custom',    'Classics'),
  ('luis', 'pending',   'Pending'),
  ('luis', 'favourite', 'Favourites'),
  ('luis', 'custom',    'Luis''s secret list')
) AS l(user_name, type, name) ON l.user_name = u.name;
-- "empty" deliberately has no lists.
-- ana's "Classics" has no items, to test item_count = 0.

-- ---------- List items ----------
INSERT INTO list_item (list_id, anilist_id)
SELECT ul.id, i.anilist_id
FROM user_list ul
JOIN users u ON u.id = ul.user_id
JOIN (VALUES
  ('ana',  'Pending',            154587),
  ('ana',  'Pending',            140960),
  ('ana',  'Pending',            113415),
  ('ana',  'Favourites',             97940),
  ('ana',  'Favourites',             5114),
  ('ana',  'To watch with friends',   16498),
  ('ana',  'To watch with friends',   101922),
  ('luis', 'Pending',            21),
  ('luis', 'Favourites',             1535),
  ('luis', 'Luis''s secret list', 20)
) AS i(user_name, list_name, anilist_id)
  ON i.user_name = u.name AND i.list_name = ul.name;

-- ---------- Progress ----------
-- Covers all four ENUM values to test the ?status= filter
INSERT INTO user_anime_progress (user_id, anilist_id, episodes_watched, status)
SELECT u.id, p.anilist_id, p.episodes, p.status::watch_status
FROM users u
JOIN (VALUES
  ('ana',  97940,  120, 'watching'),
  ('ana',  5114,    64, 'completed'),
  ('ana',  16498,   25, 'paused'),
  ('ana',  21,      50, 'dropped'),
  ('ana',  101922,   0, 'watching'),  -- 0 episodes: tests the zero case
  ('luis', 1535,    37, 'completed'),
  ('luis', 21,     300, 'watching')   -- same anime as ana: each user sees their own
) AS p(user_name, anilist_id, episodes, status) ON p.user_name = u.name;

COMMIT;

-- Summary to check that everything was inserted
SELECT u.name,
       (SELECT count(*) FROM user_list ul WHERE ul.user_id = u.id) AS lists,
       (SELECT count(*) FROM list_item li JOIN user_list ul ON ul.id = li.list_id
         WHERE ul.user_id = u.id) AS items,
       (SELECT count(*) FROM user_anime_progress p WHERE p.user_id = u.id) AS progress
FROM users u ORDER BY u.id;
