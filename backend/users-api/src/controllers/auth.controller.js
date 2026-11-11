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

const jwt_secret = process.env.JWT_SECRET;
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
  console.log(`Parece que esto es lo que habia dentro de la request: ${req.body}`);
  const nombre = req.body.name;
  if (nombre.lenght >= 30) {
    return res.status(400).json({ code: 400, error: "nombre muy largo" });
  }
  const usuario_encontrado = await findByName(nombre);
  if ( usuario_encontrado) {
    return res.status(409).json({ code: 409, error: "el nombre ya existe" });
  }
  // Parece que el nombre cumple y no existe 
  const contra_hash = await bcrypt.hash(req.body.password, 10);
  const user = await createUser(nombre, contra_hash);
  console.log(`Se ha creado el usuario: ${user}`)
  const token = jwt.sign({ sub: user.id, name: user.name },
    jwt_secret,
    { expiresIn: "1d", algorithm: "HS256" });
  const user_json = {
    id: user.id,
    name: user.name,
    avatar_url: user.avatar_url,
    created_at: user.created_at
  };
  return res.status(201).json({token: token, user: user_json})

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
  const usuario = await findByName(req.body.name);
  if (!usuario){
    return res.status(401).json({code: 401, error: "credenciales incorrectas"});
  }
  const comparacion = await bcrypt.compare(req.body.password, usuario.password_hash)
  if (!comparacion){
    return res.status(401).json({code: 401, error: "credenciales incorrectas [contra]"})
  } else {
    const token = jwt.sign({ sub: usuario.id, name: usuario.name },
    jwt_secret,
    { expiresIn: "1d", algorithm: "HS256" });
  const user_json = {
    id: usuario.id,
    name: usuario.name,
    avatar_url: usuario.avatar_url,
    created_at: usuario.created_at
  };
    return res.status(200).json({token: token, user: user_json})
  }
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
  return res.status(204).json({code: 204, msg: "Parece que se tiene que borrar la token en cliente de momento"})
}
