// Authentication controllers.

import { findByName, findById, createUserWithDefaultLists, updateAvatar } from "../repositories/users.repository.js";
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { config } from "../config.js";

// Same source that auth.middleware.js uses to verify.
const jwtSecret = config.jwtSecret;

// Builds { token, user } for signup and login.
function buildAuthResponse(user) {
  const token = jwt.sign({ sub: user.id, name: user.name },
    jwtSecret,
    { expiresIn: config.jwtExpiresIn, algorithm: "HS256" });
  const publicUser = {
    id: user.id,
    name: user.name,
    avatar_url: user.avatar_url,
    created_at: user.created_at
  };
  return { token: token, user: publicUser }
}

// Checks that the body has name and password as strings. Returns an error message
// or null. Length limits apply only to signup.
function validateCredentials(body) {
  if (!body) return "missing request body"
  if (!body.name) return "missing name in request"
  if (!body.password) return "missing password in request"
  if (!isString(body.name)) return "name is not a string";
  if (!isString(body.password)) return "password is not a string";
  return null
}

function normalizeName(name){
  return name.trim()
}

// POST /signup  { name, password }  -> 201 { token, user }
// 409 if the name is taken, including a race between two inserts (Postgres 23505).
// bcrypt only uses the first 72 bytes of the password.
export async function signup(req, res) {
  const validationError = validateCredentials(req.body);
  if (validationError) return res.status(400).json({code: 400, error: `${validationError}`})
  if (req.body.password.length > 50) return res.status(400).json({ code: 400, error: "password too long" });
  if (req.body.password.length < 8) return res.status(400).json({ code: 400, error: "password too short" });

  const name = normalizeName(req.body.name);
  if (name.length > 30) return res.status(400).json({ code: 400, error: "name too long" });
  if (name.length < 3) return res.status(400).json({ code: 400, error: "name too short (watch out for spaces)" });
  const existingUser = await findByName(name);
  if (existingUser) return res.status(409).json({ code: 409, error: "name already exists" });
  
  const passwordHash = await bcrypt.hash(req.body.password, 10);
  let user;
  try {
    user = await createUserWithDefaultLists(name, passwordHash);
    
  } catch (error) {
    if (error.code === "23505") return res.status(409).json({code: 409, error: `Concurrent signup: the name already exists`});
    console.error(`Failed to create a user:\n${error}`)
    return res.status(500).json({code: 500, error: `Internal error while creating a user`})
  }
  return res.status(201).json(buildAuthResponse(user))

}
function isString(variable) {
  return typeof variable === "string"
}
// POST /login  { name, password }  -> 200 { token, user }
// The same generic 401 for an unknown user and for a wrong password.
export async function login(req, res) {
  const credentialsError = validateCredentials(req.body);
  if (credentialsError) return res.status(400).json({code: 400, error: `${credentialsError}`});
  const name = normalizeName(req.body.name)
  const user = await findByName(name);
  if (!user) return res.status(401).json({ code: 401, error: "incorrect credentials" });
  const passwordMatches = await bcrypt.compare(req.body.password, user.password_hash)
  if (!passwordMatches) return res.status(401).json({ code: 401, error: "incorrect credentials" });
  return res.status(200).json(buildAuthResponse(user))
}

// POST /logout -> 204
// JWTs are stateless (no server sessions): logging out means the client deletes
// the token. The endpoint gives the frontend a symmetrical call.
export async function logout(req, res) {
  res.status(204).end();
}

// GET /me (protected) -> the logged-in user's profile.
// 404 if the user was deleted while the token is still valid.
export async function me(req, res) {
  const user = await findById(req.user.sub);
  if (!user) return res.status(404).json({code: 404, error: "user not found"});
  return res.status(200).json(user);
}

// Only http(s): other schemes (javascript:, data:) have no place in a picture URL.
function isWebUrl(value) {
  const url = URL.parse(value);
  return url !== null && (url.protocol === "http:" || url.protocol === "https:");
}

// PATCH /me (protected)  { avatar_url }  -> the updated profile.
// null or an empty string removes the picture. 200 characters is the column size.
export async function updateMe(req, res) {
  const value = req.body?.avatar_url;
  if (value !== null && !isString(value)) {
    return res.status(400).json({ code: 400, error: "avatar_url must be a string or null" });
  }
  const avatarUrl = value?.trim() || null;
  if (avatarUrl && (avatarUrl.length > 200 || !isWebUrl(avatarUrl))) {
    return res.status(400).json({ code: 400, error: "avatar_url must be an http(s) URL of up to 200 characters" });
  }
  return res.status(200).json(await updateAvatar(req.user.sub, avatarUrl));
}
