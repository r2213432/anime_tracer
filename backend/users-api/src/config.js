// Configuración del servicio: el ÚNICO sitio que lee process.env.
//
// ¿Por qué existe este archivo?
//   Antes cada archivo leía sus variables por su cuenta y algunos tenían un
//   valor por defecto y otros no. Así, auth.controller.js firmaba los JWT con
//   un secreto y auth.middleware.js los verificaba con otro (undefined): todos
//   los tokens salían "inválidos". Centralizándolo aquí, todos los módulos
//   importan el MISMO valor y eso ya no puede pasar.
//
// ¿Cómo se usa?
//   import { config } from "../config.js";
//   config.jwtSecret, config.databaseUrl, config.port
//
// ¿De dónde salen los valores?
//   - En Docker: de compose.yaml (sección environment del servicio users-api),
//     que a su vez los toma del .env de la raíz del repositorio.
//   - En local: del archivo backend/users-api/.env, que "pnpm dev" y
//     "pnpm start" cargan con la opción --env-file-if-exists de Node.
//     Ese archivo está en .gitignore y en .Dockerignore: nunca se sube.
//     Usa .env.example (mismo directorio) como plantilla.
//
// Regla importante: aquí NO hay valores por defecto para secretos ni para la
// conexión a la base de datos. Si falta uno, el servicio se niega a arrancar
// con un mensaje claro ("fail fast"). Es mucho mejor que arrancar con un
// valor equivocado y descubrirlo después con un error confuso, como pasó con
// el host "base" de la base de datos o con el "token invalido".

// Lee una variable obligatoria. Si no existe o está vacía, lanza un error en
// el momento de importar este módulo, es decir, al arrancar el servidor.
function required(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(
      `Falta la variable de entorno ${name}. ` +
      `En local, revisa backend/users-api/.env; en Docker, el .env de la raíz.`
    );
  }
  return value;
}

// Object.freeze impide que otro módulo cambie la configuración por error
// (por ejemplo, config.jwtSecret = "..." lanzaría un error en modo estricto,
// que es el modo de los módulos ES).
export const config = Object.freeze({
  // El puerto SÍ tiene valor por defecto: no es secreto y 3000 es el que
  // espera el gateway. process.env siempre da strings, por eso se convierte
  // a número con Number().
  port: Number(process.env.PORT ?? 3000),

  // Cadena de conexión de PostgreSQL.
  // Formato: postgres://usuario:clave@host:5432/nombre_base
  //   - En local el host es "localhost".
  //   - En Docker es "db" (el nombre del servicio en compose.yaml).
  databaseUrl: required("DATABASE_URL"),

  // Secreto con el que se FIRMAN (controlador) y se VERIFICAN (middleware)
  // los JWT. Tiene que ser el mismo en los dos sitios, y también en anime-api
  // cuando verifique tokens. Genera uno con: openssl rand -hex 32
  jwtSecret: required("JWT_SECRET"),

  // Duración de los tokens. Como string lleva unidad ("1d", "12h").
  // Con un número serían segundos.
  jwtExpiresIn: "1d",
});
