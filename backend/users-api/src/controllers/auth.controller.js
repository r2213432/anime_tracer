// Controladores de autenticación.
// Cada función recibe (req, res) y es responsable de:
//   - leer y validar los datos de la petición
//   - llamar al repositorio / generar el JWT
//   - responder con el código HTTP correcto
//
// Convención de respuestas que usaremos:
//   201 -> usuario creado (signup)
//   200 -> login correcto, devuelve { token, user }
//   204 -> logout correcto, sin body
//   400 -> datos inválidos
//   401 -> credenciales incorrectas
//   409 -> el nombre de usuario ya existe
//   500 -> error inesperado

import { findByName, createUser, findById } from "../repositories/users.repository.js";
// TODO (Fase 0): cuando lo implementes, importa también findById para GET /me.
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { config } from "../config.js";

// El secreto y la expiración vienen de config.js (la misma fuente que usa
// auth.middleware.js para verificar), así que firma y verificación coinciden.
const jwt_secret = config.jwtSecret;

// ---------------------------------------------------------------------------
// Helpers compartidos por signup y login.
// ---------------------------------------------------------------------------

// Construye { token, user } para signup y login.
// Consejo: la expiración y los campos públicos se cambian solo aquí. Ojo con
// expiresIn: un string lleva unidad ("7d", "1h"); un número son SEGUNDOS.
function construirAuthResponse(user) {
  const token = jwt.sign({ sub: user.id, name: user.name },
    jwt_secret,
    { expiresIn: config.jwtExpiresIn, algorithm: "HS256" });
  const user_json = {
    id: user.id,
    name: user.name,
    avatar_url: user.avatar_url,
    created_at: user.created_at
  };
  return { token: token, user: user_json }
}

// Valida que el body tenga name y password como strings.
// Devuelve un mensaje de error o null. Los límites de longitud viven solo en
// signup. Consejo: si añades más reglas de formato (p. ej. caracteres
// permitidos en el nombre), ponlas aquí o en un helper, no copiadas en cada
// controlador.
function validarCredenciales(body) {
  if (!body) return "no hay cuerpo en la request"
  if (!body.name) return "no hay nombre en la request"
  if (!body.password) return "no hay una contraseña en la request"
  if (!comprobar_string(body.name)) return "el nombre no es un String";
  if (!comprobar_string(body.password)) return "el password no es un String";
  return null
}

function normalizarNombre(nombre){
  return nombre.trim()
}

// POST /signup
// Body esperado: { "name": string, "password": string }
//
// Valida el body y las longitudes, normaliza el nombre, responde 409 si ya
// existe (también en la carrera entre dos inserts, código 23505 de Postgres),
// hashea con bcrypt y responde 201 con { token, user }. Los errores
// inesperados los recoge el middleware de errores de app.js.
//
// Consejo: bcrypt solo usa los primeros 72 BYTES de la contraseña. Con tildes
// o emojis, 50 caracteres pueden superar 72 bytes; no es grave, tenlo presente.
//
// TODO (Fase 0): crear las listas por defecto del usuario nuevo.
//   Qué hay que hacer:
//     Tras crear el usuario, insertar dos filas en user_list:
//       ('pending', 'Pendientes') y ('favourite', 'Favoritos').
//   Consejos:
//     - Hazlo en el repositorio, no aquí: una función createUserWithDefaultLists
//       (o similar) en users.repository.js.
//     - Usuario y listas deben crearse JUNTOS o no crearse: usa una transacción.
//       Con pg necesitas un cliente fijo del pool (no pool.query, que puede
//       usar una conexión distinta en cada llamada):
//         const client = await pool.connect();
//         try {
//           await client.query("BEGIN");
//           ...inserts con client.query...
//           await client.query("COMMIT");
//         } catch (e) {
//           await client.query("ROLLBACK");
//           throw e;           // que el controlador siga viendo el 23505
//         } finally {
//           client.release();  // SIEMPRE, o el pool se queda sin conexiones
//         }
//     - Un solo INSERT puede meter las dos listas:
//         INSERT INTO user_list (user_id, type, name)
//         VALUES ($1, 'pending', 'Pendientes'), ($1, 'favourite', 'Favoritos')
//   Prueba: tras un signup, en psql "SELECT * FROM user_list;" debe mostrar
//   las dos listas con el user_id nuevo.
export async function signup(req, res) {
  const error_validacion = validarCredenciales(req.body);
  if (error_validacion) return res.status(400).json({code: 400, error: `${error_validacion}`})
  if (req.body.password.length > 50) return res.status(400).json({ code: 400, error: "contraseña muy larga" });
  if (req.body.password.length < 8) return res.status(400).json({ code: 400, error: "contraseña muy corta" });

  const nombre = normalizarNombre(req.body.name);
  if (nombre.length > 30) return res.status(400).json({ code: 400, error: "nombre muy largo" });
  if (nombre.length < 3) return res.status(400).json({ code: 400, error: "nombre muy corto (ten cuidado con los espacios)" });
  const usuario_encontrado = await findByName(nombre);
  if (usuario_encontrado) return res.status(409).json({ code: 409, error: "el nombre ya existe" });
  
  // Parece que el nombre cumple y no existe ya en la base de datos
  const contra_hash = await bcrypt.hash(req.body.password, 10);
  let user;
  try {
    user = await createUser(nombre, contra_hash);
  } catch (error) {
    if (error.code === "23505") return res.status(409).json({code: 409, error: `Parece que ha habido carrera de inserts en signup`});
    console.error(`Parece que ha fallado algo a la hora de crear un usuario:\n${error}`)
    return res.status(500).json({code: 500, error: `Error interno al crear un usuario`})
  }
  return res.status(201).json(construirAuthResponse(user))

}
function comprobar_string(variable) {
  return typeof variable === "string"
}
// POST /login
// Body esperado: { "name": string, "password": string }
//
// Valida el body, normaliza el nombre igual que en signup y responde 401 con
// un mensaje genérico tanto si el usuario no existe como si la contraseña es
// incorrecta. Si todo va bien, 200 con el mismo { token, user } que signup.
//
// Avanzado (opcional): cuando el usuario no existe no se ejecuta
// bcrypt.compare, así que responde más rápido, y esa diferencia de tiempo
// delata si el nombre existe. Se suele evitar comparando contra un hash falso.
export async function login(req, res) {
  const error_credenciales = validarCredenciales(req.body);
  if (error_credenciales) return res.status(400).json({code: 400, error: `${error_credenciales}`});
  const nombre = normalizarNombre(req.body.name)
  const usuario = await findByName(nombre);
  if (!usuario) return res.status(401).json({ code: 401, error: "credenciales incorrectas" });
  const comparacion = await bcrypt.compare(req.body.password, usuario.password_hash)
  if (!comparacion) return res.status(401).json({ code: 401, error: "credenciales incorrectas" });
  return res.status(200).json(construirAuthResponse(usuario))
}

// POST /logout
//
// IMPORTANTE: un JWT es stateless. El servidor no guarda sesiones, así que
// "cerrar sesión" consiste principalmente en que el CLIENTE borre el token.
// Este endpoint existe para que el frontend tenga una llamada simétrica y para
// poder añadir revocación en el futuro (lista negra en Redis, o una columna
// token_version en users).
//
// Responde 204 sin body.
//
// Consejo para el futuro: si implementas revocación, aquí leerías el header
// Authorization, verificarías el token (puedes reutilizar requireAuth en la
// ruta) y lo invalidarías. Con tokens de 1 día, la revocación es lo que te
// permitiría expulsar una sesión robada antes de que caduque.
export async function logout(req, res) {
  res.status(204).end();
}

// GET /me  (protegida con requireAuth en auth.routes.js)
// Devuelve el perfil del usuario logueado: { id, name, avatar_url, created_at }
//
// TODO (Fase 0):
//   1. El id viene del token: req.user.sub (requireAuth ya lo verificó).
//   2. Implementa findById(id) en users.repository.js. Ojo: que el SELECT NO
//      traiga password_hash, aquí no hace falta y así no se puede filtrar.
//   3. Si no existe (usuario borrado con un token aún válido) -> 404.
//   4. Si existe -> 200 con la fila.
// El frontend lo usará al arrancar para saber si el token guardado sigue
// valiendo y para pintar el nombre/avatar en la barra lateral.
// Prueba: curl con el token de login -> 200; sin token -> 401.
export async function me(req, res) {
  const usuario = await findById(req.user.sub);
  if (!usuario) return res.status(404).json({code: 404, error: "usuario no encontrado"});
  return res.status(200).json(usuario);
}
