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

import { findByName, createUser } from "../repositories/users.repository.js";
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { config } from "../config.js";

// El secreto y la expiración vienen de config.js (la misma fuente que usa
// auth.middleware.js para verificar), así que firma y verificación coinciden.
const jwt_secret = config.jwtSecret;

// ---------------------------------------------------------------------------
// Helpers compartidos por signup y login.
// ---------------------------------------------------------------------------

// Construye { token, user } para signup y login (hecho).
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

// Valida que el body tenga name y password como strings (hecho).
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
// Hecho: validación del body y longitudes, trim del nombre, 409 por duplicado
// (también la carrera, con el código 23505), hash con bcrypt y respuesta 201.
// Los errores inesperados (findByName, bcrypt.hash) los recoge el middleware
// de errores de app.js: Express 5 reenvía lo que lance una función async.
//
// Pendiente:
//   - Ese middleware tiene un bug (ver app.js). Mientras no lo arregles, un
//     fallo de base de datos aquí no devolverá tu JSON de 500.
//   - Consejo: bcrypt solo usa los primeros 72 BYTES de la contraseña. Tu
//     máximo de 50 caracteres es razonable, pero con tildes o emojis 50
//     caracteres pueden superar 72 bytes; no es grave, solo tenlo presente.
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
// Hecho: validación del body, nombre normalizado igual que en signup,
// mensaje genérico de 401 para usuario o contraseña incorrectos, y respuesta
// 200 con el mismo token que signup. Los errores inesperados los recoge el
// middleware de errores de app.js.
//
// Pendiente:
//   - BUG: en la validación del body usas `${error}`, pero la variable ahora
//     se llama error_credenciales. `error` no existe en ese punto, así que
//     un body inválido provoca un ReferenceError (500) en lugar del 400.
//     Es el mismo fallo que tuviste en signup al renombrar. Consejo: tras
//     renombrar una variable, busca en el archivo todos sus usos.
//   - Avanzado (opcional): cuando el usuario no existe no se ejecuta
//     bcrypt.compare, así que responde más rápido. Esa diferencia de tiempo
//     también delata si el nombre existe; se suele evitar comparando contra un
//     hash falso fijo.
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
// Hecho: responde 204 sin body.
//
// Consejo para el futuro: si implementas revocación, aquí leerías el header
// Authorization, verificarías el token (puedes reutilizar requireAuth en la
// ruta) y lo invalidarías. Con tokens de 1 día, la revocación es lo que te
// permitiría expulsar una sesión robada antes de que caduque.
export async function logout(req, res) {
  res.status(204).end();
}
