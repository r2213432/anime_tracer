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

if (!process.env.JWT_SECRET) {
  throw new Error("Falta la variable de entorno JWT_SECRET");
}
const jwt_secret = process.env.JWT_SECRET;

// ---------------------------------------------------------------------------
// Helpers compartidos por signup y login (para no repetir código).
// ---------------------------------------------------------------------------

// Construye la respuesta de autenticación: { token, user }.
//
// Propósito: signup y login terminan igual (firmar el JWT y devolver los datos
// públicos del usuario). Si algún día cambias la expiración, el payload o los
// campos públicos, solo tendrás que tocarlo aquí.
//
// Recibe: la fila del usuario tal como la devuelve el repositorio.
// Devuelve: { token, user } donde user NO incluye password_hash.
//
// Pasos sugeridos:
//   1. Firmar el JWT con el mismo payload, secreto, algoritmo y expiración
//      que usas ahora en los dos controladores.
//   2. Armar el objeto user con solo los campos públicos
//      (id, name, avatar_url, created_at).
//   3. Devolver ambos. El controlador solo pone el status y llama a res.json.
//
// Pista: tanto signup (201) como login (200) acabarían con una sola línea
// parecida a: res.status(X).json(construirAuthResponse(user))
function construirAuthResponse(user) {
  // TODO: implementar los pasos de arriba.
  const token = jwt.sign({ sub: user.id, name: user.name },
    jwt_secret,
    { expiresIn: "7d", algorithm: "HS256" });
  const user_json = {
    id: user.id,
    name: user.name,
    avatar_url: user.avatar_url,
    created_at: user.created_at
  };
  return { token: token, user: user_json }
}

// (Opcional) Valida el body de signup y login y dice qué falló.
//
// Propósito: las comprobaciones "hay body, hay name, es string, hay password,
// es string" se repiten casi idénticas en los dos controladores.
//
// Idea: devolver un mensaje de error (string) si algo falla, o null si todo
// está bien. Cada controlador hace: const error = validar(req.body); si hay
// error -> 400. Los límites de longitud (3-30 el nombre, 8+ la contraseña)
// pueden ir solo en signup, porque en login basta con que sean strings.
// Esto es lo que te permitiría tener un único código 400 coherente.
function validarCredenciales(body) {
  // TODO: implementar según la idea de arriba.
  if (!body) return "no hay cuerpo en la request"
  if (!body.name) return "no hay nombre en la request"
  if (!body.password) return "no hay una contraseña en la request"
  if (!comprobar_string(body.name)) return "el nombre no es un String";
  if (!comprobar_string(body.password)) return "el password no es un String";
  return null
}

// POST /signup
// Body esperado: { "name": string, "password": string }
//
// Pasos sugeridos:
//   1. Validar que name y password llegan y tienen una longitud razonable
//      (por ejemplo: name entre 3 y 30 caracteres, password mínimo 8).
//      Si no, responder 400.
//   2. Comprobar con findByName si el nombre ya existe.
//      Si existe, responder 409.
//   3. Hashear la contraseña con bcryptjs ANTES de guardarla.
//      Pista: const passwordHash = await bcrypt.hash(password, 10);
//   4. Crear el usuario con createUser(name, passwordHash).
//   5. Firmar un JWT para dejarlo logueado automáticamente (opcional).
//      Pista: jwt.sign({ sub: user.id, name: user.name },
//                       process.env.JWT_SECRET,
//                       { expiresIn: "7d", algorithm: "HS256" });
//   6. Responder 201 con { token, user } (sin password_hash).
export async function signup(req, res) {
  // TODO: implementar los pasos de arriba.
  // De momento voy a saltarme las verificaciones de contraseña
  const error_validacion = validarCredenciales(req.body);
  if (error_validacion) return res.status(400).json({code: 400, error: `${error_validacion}`})
  console.log(`Parece que esto es lo que habia dentro de la request:`);
  console.log(req.body)
  if (req.body.password.length > 50) return res.status(400).json({ code: 400, error: "contraseña muy larga" });
  if (req.body.password.length < 8) return res.status(400).json({ code: 400, error: "contraseña muy corta" });

  const nombre = req.body.name.trim();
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
    console.log(`Parece que ha fallado algo a la hora de crear un usuario:\n${error}`)
    return res.status(500).json({code: 500, error: `Error interno al crear un usuario`})
  }
  console.log(`Se ha creado el usuario:`)
  console.log(user);
  return res.status(201).json(construirAuthResponse(user))

}
function comprobar_string(variable) {
  return typeof variable === "string"
}
// POST /login
// Body esperado: { "name": string, "password": string }
//
// Pasos sugeridos:
//   1. Buscar el usuario por name con findByName.
//   2. Si no existe, responder 401 con un mensaje genérico
//      ("Credenciales inválidas") para no revelar si el nombre existe.
//   3. Comparar la contraseña recibida con password_hash.
//      Pista: const ok = await bcrypt.compare(password, user.password_hash);
//   4. Si no coincide, responder 401.
//   5. Si coincide, firmar el JWT con el MISMO formato que en signup:
//      payload mínimo { sub: user.id, name: user.name }, algoritmo HS256,
//      expiración de 7 días.
//   6. Responder 200 con { token, user: { id, name, avatar_url } }.
export async function login(req, res) {
  // TODO: implementar los pasos de arriba.
  const error = validarCredenciales(req.body);
  if (error) return res.status(400).json({code: 400, error: `${error}`})
  const usuario = await findByName(req.body.name);
  if (!usuario) return res.status(401).json({ code: 401, error: "credenciales incorrectas" });
  const comparacion = await bcrypt.compare(req.body.password, usuario.password_hash)
  if (!comparacion) return res.status(401).json({ code: 401, error: "credenciales incorrectas [contra]" });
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
// Pasos sugeridos:
//   1. De momento, responder 204 sin body.
//   2. Si más adelante implementas revocación, aquí leerías el header
//      Authorization, verificarías el token y lo invalidarías.
export async function logout(req, res) {
  // TODO: implementar los pasos de arriba.
  console.log("Parece que se tiene que borrar la token en cliente de momento");
  res.status(204).end();
}
