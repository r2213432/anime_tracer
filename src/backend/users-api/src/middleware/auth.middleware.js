// Protects routes that require a logged-in user: checks
// "Authorization: Bearer <token>", verifies the JWT (HS256) and leaves the
// payload in req.user ({ sub: <user id>, name, iat, exp }).
// Apply it per route or router, never globally: /login and /signup must stay public.

import jwt from 'jsonwebtoken'
import { config } from '../config.js';
import { findById } from '../repositories/users.repository.js';

export async function requireAuth(req, res, next) {
  const authHeader = req.headers['authorization'];
  if (!authHeader) return res.status(401).json({code: 401, error: "missing authentication header"});
  const auth_val = authHeader.split(' ');
  const scheme = auth_val[0];
  if (!scheme || scheme.toLowerCase() !== "bearer") return res.status(401).json({code: 401, error: "authentication scheme must be Bearer"})
  const token = auth_val[1]; 
  if (!token) return res.status(401).json({code: 401, error: "Unauthorized, no token provided"});
  try {
    req.user = jwt.verify(token, config.jwtSecret, {algorithms: ['HS256']});
  } catch (error) {
    return res.status(401).json({code: 401, error: "invalid token"})
  }
  // A token stays valid until it expires, even if its user no longer exists
  // (e.g. the database was recreated). Outside the try, so that a database
  // error is a 500 and not an "invalid token".
  if (!(await findById(req.user.sub))) {
    return res.status(401).json({code: 401, error: "user no longer exists"});
  }
  next();
}
