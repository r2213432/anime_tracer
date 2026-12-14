// Client-side authentication (SPA).
//
// The JWT is kept in localStorage. It is the simplest option for an SPA, but any
// JavaScript on the page can read it (XSS risk). Good enough for this project;
// production apps usually prefer an HttpOnly cookie.
//
// All URLs go through the gateway (nginx) and start with /api/users/.
import { request } from "./api.js";
const TOKEN_KEY = "anime_tracer_token";

// Public user data returned by users-api.
export interface AuthUser {
  id: number;
  name: string;
  avatar_url?: string | null;
  created_at?: string; // only sent by /me
}

// Expected response of /login and /signup.
export interface AuthResponse {
  token: string;
  user: AuthUser;
}

export function saveToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
}

// Current token, or null if there is no session.
export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY);
}

// Authorization header ready to be used with fetch.
export function authHeaders(): Record<string, string> {
  if (getToken()) {
    return { Authorization: `Bearer ${getToken()}` };
  }
  return {};
}

// POST /api/users/signup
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

// The JWT is stateless, so the server does not invalidate it: logging out just
// discards the local token.
export async function logout(): Promise<void> {
  clearToken();
  
}

// GET /api/users/me
export async function getMe(): Promise<AuthUser> {
  return request<AuthUser>("/api/users/me");
}

// PATCH /api/users/me. An empty string removes the picture.
export async function updateAvatar(avatarUrl: string): Promise<AuthUser> {
  return request<AuthUser>("/api/users/me", {
    method: "PATCH",
    body: JSON.stringify({ avatar_url: avatarUrl }),
  });
}
