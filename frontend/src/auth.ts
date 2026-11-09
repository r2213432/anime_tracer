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
  // TODO
}

// Devuelve el token actual o null si no hay sesión.
// Pista: localStorage.getItem(TOKEN_KEY)
export function getToken(): string | null {
  // TODO: sustituye este "return null" por la lectura real.
  return null;
}

// Borra el token del navegador.
// Pista: localStorage.removeItem(TOKEN_KEY)
export function clearToken(): void {
  // TODO
}

// Devuelve la cabecera Authorization lista para usar en fetch.
// Pista: si hay token -> { Authorization: `Bearer ${token}` }
//         si no hay token -> {}
export function authHeaders(): Record<string, string> {
  // TODO: sustituye este "return {}" por la cabecera real.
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
): Promise<AuthResponse | void> {
  // TODO: implementar los pasos de arriba.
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
): Promise<AuthResponse | void> {
  // TODO: implementar los pasos de arriba.
}

// Logout.
//
// El servidor no invalida el JWT porque es stateless. Los pasos son:
//   1. (Opcional) llamar a POST /api/users/logout para dejar preparada una
//      futura revocación en servidor.
//   2. clearToken() SIEMPRE, incluso si la llamada falla (usa try/finally).
//   3. Redirigir a la vista de login cuando exista el router de la SPA.
export async function logout(): Promise<void> {
  // TODO: implementar los pasos de arriba.
}
