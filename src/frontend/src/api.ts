// Everything that talks to the backend. Views do NOT use fetch directly.
// Paths are relative and go through the gateway: /api/users/... and /api/anime/...

import { authHeaders } from "./auth.js";

// Shape of an anime exactly as anime-api returns it (schemas.py).
export interface Anime {
  id: number;
  title: string;
  image: string;
  description: string | null;
  status: string | null;
  episodes: number | null;
  score: number | null;
  season: string | null;
}


// API error that also keeps the HTTP code (404, 401...), so that callers can
// tell cases apart.
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(url, { ...options, headers: { ...authHeaders(), ...(options.body ? { "Content-Type": "application/json" } : {}) } });
  if (!res.ok) {
    let errorMessage = `Error ${res.status}`;
    try{
      const data = await res.json();
      if ("error" in data && typeof data.error === "string") {
        errorMessage = data.error;
      } else if (typeof data.detail === "string") {
        errorMessage = data.detail;
      } else if (Array.isArray(data.detail)) {
        // FastAPI validation errors (422): [{ loc: ["body", "description"], msg }]
        errorMessage = data.detail
          .map((item: { loc: (string | number)[]; msg: string }) => `${item.loc.at(-1)}: ${item.msg}`)
          .join(", ");
      }
    } catch {
      // Ignore JSON parsing errors
    }
    throw new ApiError(res.status, errorMessage);
  }
  if (res.status === 204) {
    return {} as T; // No body, return an empty object.
  }
  return res.json() as T;
}

export async function searchAnime(query: string): Promise<Anime[]> {
  return request<Anime[]>(`/api/anime/search?q=${encodeURIComponent(query)}`);
}

// POST /api/anime/nl-search with { description } as JSON.
export async function nlSearch(description: string): Promise<Anime[]> {
  return request<Anime[]>("/api/anime/nl-search", {
    method: "POST",
    body: JSON.stringify({ description })
  });
}

// GET /media?ids=1,5,21 accepts at most 50 ids and does not keep the requested
// order, so ids are chunked and reordered. Ids AniList does not return are skipped.
export async function getAnimes(ids: number[]): Promise<Anime[]> {
  const byId = new Map<number, Anime>();
  for (let start = 0; start < ids.length; start += 50) {
    const chunk = ids.slice(start, start + 50);
    const animes = await request<Anime[]>(`/api/anime/media?ids=${chunk.join(",")}`);
    for (const anime of animes) byId.set(anime.id, anime);
  }
  return ids.flatMap((id) => byId.get(id) ?? []);
}

// ---------- Lists (users-api, require a token) ----------
export interface AnimeList {
  id: number;
  type: "pending" | "favourite" | "custom";
  name: string;
  item_count?: number; // only returned by GET /lists
}

export function getLists(): Promise<AnimeList[]> {
  return request<AnimeList[]>("/api/users/lists");
}

export function createList(name: string): Promise<AnimeList> {
  return request<AnimeList>("/api/users/lists", { method: "POST", body: JSON.stringify({ name }) });
}

export function renameList(id: number, name: string): Promise<AnimeList> {
  return request<AnimeList>(`/api/users/lists/${id}`, { method: "PATCH", body: JSON.stringify({ name }) });
}

export function deleteList(id: number): Promise<void> {
  return request<void>(`/api/users/lists/${id}`, { method: "DELETE" });
}

export function getListItems(id: number): Promise<{ anilist_id: number; added_at: string }[]> {
  return request(`/api/users/lists/${id}/items`);
}

export function addToList(id: number, anilistId: number): Promise<unknown> {
  return request(`/api/users/lists/${id}/items`, {
    method: "POST",
    body: JSON.stringify({ anilist_id: anilistId }),
  });
}

export function removeFromList(id: number, anilistId: number): Promise<void> {
  return request<void>(`/api/users/lists/${id}/items/${anilistId}`, { method: "DELETE" });
}

// ---------- Progress (users-api, requires a token) ----------
export type WatchStatus = "watching" | "completed" | "paused" | "dropped";

export interface Progress {
  anilist_id: number;
  episodes_watched: number;
  status: WatchStatus;
}

// Having no progress (404) is normal, not an error: returns null.
export async function getProgress(anilistId: number): Promise<Progress | null> {
  try {
    return await request<Progress>(`/api/users/progress/${anilistId}`);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

export function saveProgress(anilistId: number, episodes: number, status: WatchStatus): Promise<Progress> {
  return request<Progress>(`/api/users/progress/${anilistId}`, {
    method: "PUT",
    body: JSON.stringify({ episodes_watched: episodes, status }),
  });
}

export function deleteProgress(anilistId: number): Promise<void> {
  return request<void>(`/api/users/progress/${anilistId}`, { method: "DELETE" });
}
