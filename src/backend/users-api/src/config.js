// Service configuration: the only place that reads process.env, so every module
// sees the same values (e.g. the JWT secret used to sign and to verify).
//
// Values come from compose.yaml in Docker, or from backend/users-api/.env when
// running locally (see .env.example).
//
// There are deliberately no defaults for secrets or the database connection:
// the service fails at startup instead of failing later with a confusing error.

// Reads a mandatory variable; throws at import time if it is missing or empty.
function required(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(
      `Missing environment variable ${name}. ` +
      `Locally, check backend/users-api/.env; in Docker, the .env next to compose.yaml.`
    );
  }
  return value;
}

// Object.freeze prevents other modules from changing the configuration by mistake.
export const config = Object.freeze({
  // The port does have a default: it is not secret and the gateway expects 3000.
  port: Number(process.env.PORT ?? 3000),

  // postgres://user:password@host:5432/database_name
  // The host is "localhost" locally and "db" in Docker.
  databaseUrl: required("DATABASE_URL"),

  // Used to sign and verify JWTs; anime-api needs the same one to verify tokens.
  jwtSecret: required("JWT_SECRET"),

  // Token lifetime. A string carries a unit ("1d", "12h"); a number means seconds.
  jwtExpiresIn: "1d",
});
