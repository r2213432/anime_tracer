// Todo lo que habla con el backend. Las vistas NO usan fetch directamente.
// Las rutas son relativas y pasan por el gateway: /api/users/... y /api/anime/...

import { authHeaders } from "./auth.js";

// Forma de un anime tal como lo devuelve anime-api (schemas.py).
// "string | null" es el equivalente a tu "str | None".
export interface Anime {
  id: number;
  titulo: string;
  imagen: string;
  descripcion: string | null;
  estado: string | null;
  episodios: number | null;
  puntuacion: number | null;
  temporada: string | null;
}


// Error de la API que además guarda el código HTTP (404, 401...), para que
// quien llama pueda distinguir casos.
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
    let mensaje = `Error ${res.status}`;
    try{
      const data = await res.json();
      if ("error" in data && typeof data.error === "string") {
        mensaje = data.error;
      } else if (typeof data.detail === "string") {
        mensaje = Array.isArray(data.detail) ? data.detail.join(", ") : data.detail;
      }
    } catch {
      // Ignorar errores al parsear JSON
    }
    throw new ApiError(res.status, mensaje);
  }
  if (res.status === 204) {
    return {} as T; // No hay cuerpo, devolvemos un objeto vacío.
  }
  return res.json() as T;
}

// Ya funciona. Cuando tengas request(), déjala en una línea.
export async function searchAnime(query: string): Promise<Anime[]> {
  return request<Anime[]>(`/api/anime/search?q=${encodeURIComponent(query)}`);
}

// POST /api/anime/nl-search con { description } como JSON.
export async function nlSearch(description: string): Promise<Anime[]> {
  return request<Anime[]>("/api/anime/nl-search", {
    method: "POST",
    body: JSON.stringify({ description })
  });
}

// GET /media?ids=1,5,21 admite como mucho 50 ids y no respeta el orden pedido:
// se trocea y se reordena. Los ids que AniList no devuelva se omiten.
export async function getAnimes(ids: number[]): Promise<Anime[]> {
  const byId = new Map<number, Anime>();
  for (let start = 0; start < ids.length; start += 50) {
    const chunk = ids.slice(start, start + 50);
    const animes = await request<Anime[]>(`/api/anime/media?ids=${chunk.join(",")}`);
    for (const anime of animes) byId.set(anime.id, anime);
  }
  return ids.flatMap((id) => byId.get(id) ?? []);
}

// ---------- Listas (users-api, piden token) ----------
export interface AnimeList {
  id: number;
  type: "pending" | "favourite" | "custom";
  name: string;
  item_count?: number; // solo lo trae GET /lists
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

// ---------- Progreso (users-api, pide token) ----------
export type WatchStatus = "watching" | "completed" | "paused" | "dropped";

export interface Progress {
  anilist_id: number;
  episodes_watched: number;
  status: WatchStatus;
}

// Que no haya progreso (404) es normal, no un error: devuelve null.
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
