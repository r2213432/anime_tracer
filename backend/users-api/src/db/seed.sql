-- backend/users-api/src/db/seed.sql
-- Datos de prueba para desarrollo. NO usar en producción.
--
-- Se puede ejecutar todas las veces que quieras: primero BORRA todo y
-- reinicia los ids, así que siempre deja la base en el mismo estado.
--
-- Cómo ejecutarlo (desde la raíz del repo, con la db levantada):
--   docker compose exec -T db sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"' < backend/users-api/src/db/seed.sql
--
-- Usuarios (contraseña de todos: 12345678)
--   ana   -> tiene listas, items y progreso
--   luis  -> tiene sus propias listas: úsalo como "el otro usuario" para
--            comprobar que ana NO puede ver ni tocar lo suyo (debe dar 404)
--   vacio -> sin listas ni progreso: para probar respuestas vacías ([])
--
-- Los anilist_id son de animes reales de AniList:
--   20 Naruto · 21 One Piece · 1535 Death Note · 5114 Fullmetal Alchemist: Brotherhood
--   16498 Attack on Titan · 97940 Black Clover · 101922 Demon Slayer
--   113415 Jujutsu Kaisen · 140960 Spy x Family · 154587 Frieren

BEGIN;

-- Vacía todas las tablas y reinicia los contadores de id (ana será id 1...).
-- CASCADE porque las demás tablas dependen de users.
TRUNCATE users, user_list, list_item, user_anime_progress RESTART IDENTITY CASCADE;

-- ---------- Usuarios ----------
-- Hash bcrypt (coste 10) de "12345678". El mismo hash vale para los tres.
INSERT INTO users (name, password_hash, avatar_url) VALUES
  ('ana',   '$2b$10$4kJ0WIfBizj6Ohrk31AcjeIKnFaF8NlFP3liNp.Szt3OaHQ3a8ZRq', NULL),
  ('luis',  '$2b$10$4kJ0WIfBizj6Ohrk31AcjeIKnFaF8NlFP3liNp.Szt3OaHQ3a8ZRq', NULL),
  ('vacio', '$2b$10$4kJ0WIfBizj6Ohrk31AcjeIKnFaF8NlFP3liNp.Szt3OaHQ3a8ZRq', NULL);

-- ---------- Listas ----------
-- Los ids se buscan por nombre de usuario en vez de escribir 1, 2, 3 a mano.
INSERT INTO user_list (user_id, type, name)
SELECT u.id, l.type::list_type, l.name
FROM users u
JOIN (VALUES
  ('ana',  'pending',   'Pendientes'),
  ('ana',  'favourite', 'Favoritos'),
  ('ana',  'custom',    'Para ver con amigos'),
  ('ana',  'custom',    'Clásicos'),
  ('luis', 'pending',   'Pendientes'),
  ('luis', 'favourite', 'Favoritos'),
  ('luis', 'custom',    'Lista secreta de luis')
) AS l(user_name, type, name) ON l.user_name = u.name;
-- "vacio" no tiene listas a propósito.
-- "Clásicos" de ana queda sin items: sirve para probar item_count = 0.

-- ---------- Items de las listas ----------
INSERT INTO list_item (list_id, anilist_id)
SELECT ul.id, i.anilist_id
FROM user_list ul
JOIN users u ON u.id = ul.user_id
JOIN (VALUES
  ('ana',  'Pendientes',            154587),
  ('ana',  'Pendientes',            140960),
  ('ana',  'Pendientes',            113415),
  ('ana',  'Favoritos',             97940),
  ('ana',  'Favoritos',             5114),
  ('ana',  'Para ver con amigos',   16498),
  ('ana',  'Para ver con amigos',   101922),
  ('luis', 'Pendientes',            21),
  ('luis', 'Favoritos',             1535),
  ('luis', 'Lista secreta de luis', 20)
) AS i(user_name, list_name, anilist_id)
  ON i.user_name = u.name AND i.list_name = ul.name;

-- ---------- Progreso ----------
-- Cubre los cuatro estados del ENUM para probar el filtro ?status=
INSERT INTO user_anime_progress (user_id, anilist_id, episodes_watched, status)
SELECT u.id, p.anilist_id, p.episodes, p.status::watch_status
FROM users u
JOIN (VALUES
  ('ana',  97940,  120, 'watching'),
  ('ana',  5114,    64, 'completed'),
  ('ana',  16498,   25, 'paused'),
  ('ana',  21,      50, 'dropped'),
  ('ana',  101922,   0, 'watching'),  -- 0 episodios: prueba el caso del 0
  ('luis', 1535,    37, 'completed'),
  ('luis', 21,     300, 'watching')   -- mismo anime que ana: cada uno ve el suyo
) AS p(user_name, anilist_id, episodes, status) ON p.user_name = u.name;

COMMIT;

-- Resumen para comprobar que todo entró bien
SELECT u.name,
       (SELECT count(*) FROM user_list ul WHERE ul.user_id = u.id) AS listas,
       (SELECT count(*) FROM list_item li JOIN user_list ul ON ul.id = li.list_id
         WHERE ul.user_id = u.id) AS items,
       (SELECT count(*) FROM user_anime_progress p WHERE p.user_id = u.id) AS progreso
FROM users u ORDER BY u.id;
