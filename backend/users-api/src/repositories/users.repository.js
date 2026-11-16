// Repositorio de usuarios.
// Aquí vive TODO el SQL relacionado con la tabla "users".
// La idea es que los controladores no escriban SQL directamente:
// controlador = lógica / validación / respuestas HTTP
// repositorio  = consultas a PostgreSQL

import { query } from "../db/pool.js";

// Busca un usuario por nombre sin distinguir mayúsculas.
// Debe devolver la fila completa (incluido password_hash) o undefined.
//
// Pista SQL:
//   SELECT id, name, password_hash, avatar_url, created_at
//   FROM users
//   WHERE lower(name) = lower($1)
//
// El índice users_name_lower_idx de init.sql hace que esta consulta sea rápida
// y que "Ana" y "ana" se consideren el mismo usuario.
/** 
 * Busca un usuario por nombre 
 * @param {string} name
 * @returns {Promise<object|undefined>}
*/
export async function findByName(name) {
  // TODO: implementar la consulta y devolver la fila.
  const resultado_query = await query(`SELECT id, name, password_hash, avatar_url, created_at FROM users WHERE lower(name) = lower($1) `, [name]);
  console.log("Aqui deberia de estar el resultado de la query findByName: ")
  console.log(resultado_query.rows[0]);
  return resultado_query.rows[0];
}

// Crea un usuario y devuelve solo los campos públicos.
//
// Pista SQL:
//   INSERT INTO users (name, password_hash)
//   VALUES ($1, $2)
//   RETURNING id, name, avatar_url, created_at
//
// Importante: passwordHash debe llegar YA hasheado desde el controlador.
// Nunca guardes la contraseña original en la base de datos.
export async function createUser(name, passwordHash) {
  // TODO: implementar el INSERT y devolver la fila creada.
  const user_creado = await query(`insert INTO users (name, password_hash) VALUES ($1, $2) RETURNING id, name, avatar_url, created_at`, [name, passwordHash]);
  console.log(`Usuario creado: ${user_creado.rows[0]}`)
  return user_creado.rows[0]
}
