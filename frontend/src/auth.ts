// Autenticación en el cliente (SPA).
//
// El JWT se guarda en localStorage. Es la forma más simple para una SPA,
// aunque ten en cuenta que cualquier JavaScript de la página puede leerlo
// (riesgo de XSS). Para este proyecto es suficiente; en producción se suele
// preferir una cookie HttpOnly.
//
// Flujo general:
//   signup -> POST /api/users/signup -> guarda el token
//   login  -> POST /api/users/login  -> guarda el token
//   logout -> borra el token local (el JWT es stateless: no hay sesión en servidor)
//
// Todas las URLs pasan por el gateway (nginx) y empiezan por /api/users/.
//
// Orden sugerido: las 4 funciones de token -> signup/login -> vista -> getMe.
//
// Para las llamadas puedes reutilizar request() de api.ts (tendrás que ponerle
// "export"): ya añade el Content-Type, la cabecera del token y convierte el
// { error } de users-api en un Error con ese mensaje. Con ella, signup y login
// son 3 o 4 líneas y los pasos con fetch de abajo te sirven solo de guía.
// Cuando estén, quita "| void" de sus tipos de retorno.
//
// Límites que valida el servidor en signup: nombre de 3 a 30 caracteres (sin
// contar espacios de los extremos) y contraseña de 8 a 50.
import { request } from "./api.js";
const TOKEN_KEY = "anime_tracer_token";

// Datos públicos del usuario que devolverá users-api.
// Ajusta los campos cuando implementes los controladores de Node.
export interface AuthUser {
  id: number;
  name: string;
  avatar_url?: string | null;
}

// Respuesta esperada de /login y /signup.
export interface AuthResponse {
  token: string;
  user: AuthUser;
}

// Guarda el token en localStorage.
// Pista: localStorage.setItem(TOKEN_KEY, token)
export function saveToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
}

// Devuelve el token actual o null si no hay sesión.
// Pista: localStorage.getItem(TOKEN_KEY)
export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

// Borra el token del navegador.
// Pista: localStorage.removeItem(TOKEN_KEY)
export function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY);
}

// Devuelve la cabecera Authorization lista para usar en fetch.
// Pista: si hay token -> { Authorization: `Bearer ${token}` }
//         si no hay token -> {}
export function authHeaders(): Record<string, string> {
  if (getToken()) {
    return { Authorization: `Bearer ${getToken()}` };
  }
  return {};
}

// POST /api/users/signup
// Body: { name, password }
//
// Pasos sugeridos:
//   1. Hacer fetch a "/api/users/signup" con:
//        method: "POST"
//        headers: { "Content-Type": "application/json" }
//        body: JSON.stringify({ name, password })
//   2. Si !res.ok, lanzar un Error con un mensaje útil:
//        409 -> ese nombre de usuario ya existe
//        400 -> datos inválidos (nombre o contraseña)
//   3. Leer la respuesta: const data = await res.json() as AuthResponse
//   4. saveToken(data.token)
//   5. Devolver data
export async function signup(
  name: string,
  password: string,
): Promise<AuthResponse> {
  const res = await request<AuthResponse>("/api/users/signup", {
    method: "POST",
    body: JSON.stringify({ name, password }),
  });
  saveToken(res.token);
  return res;
}

// POST /api/users/login
// Body: { name, password }
//
// Es el mismo patrón que signup, pero aquí:
//   - 401 significa credenciales incorrectas
//   - si todo va bien, guarda el token y devuelve { token, user }
export async function login(
  name: string,
  password: string,
): Promise<unknown> {
  const res = await request<AuthResponse>("/api/users/login", {
    method: "POST",
    body: JSON.stringify({ name, password }),
  });
  saveToken(res.token);
  return res;
}

// Logout.
//
// El servidor no invalida el JWT porque es stateless. Los pasos son:
//   1. (Opcional) llamar a POST /api/users/logout para dejar preparada una
//      futura revocación en servidor.
//   2. clearToken() SIEMPRE, incluso si la llamada falla (usa try/finally).
//   3. Redirigir a la vista de login cuando exista el router de la SPA.
export async function logout(): Promise<void> {
  clearToken();
  
}

// GET /api/users/me -> { id, name, avatar_url, created_at }
// Sirve para saber si el token guardado sigue valiendo y mostrar el nombre.
//   - sin token -> devuelve null sin llamar a nadie
//   - si la llamada falla por 401 (token caducado) -> clearToken() y null.
//     Ojo: request() solo te da el mensaje; si quieres distinguir un 401 de un
//     servidor caído, necesitarás mirar el status.
export async function getMe(): Promise<AuthUser | null> {
  // TODO
  return null;
}
