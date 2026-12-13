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


async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(url, { ...options, headers: { ...authHeaders(), ...(options.body ? { "Content-Type": "application/json" } : {}) } });
  if (!res.ok) {
    let mensaje = `Error ${res.status}`;
    try{
      const data = await res.json();
      if ("error" in data && typeof data.error === "string") {
        mensaje = data.error;
      } else if ("detail" in data && (typeof data.detail === "string" || Array.isArray(data.detail))) {
        mensaje = Array.isArray(data.detail) ? data.detail.join(", ") : data.detail;
      }
    } catch {
      // Ignorar errores al parsear JSON
    }
    throw new Error(mensaje);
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

// La ficha (getAnime) la añadirás cuando hagas esa vista: GET /api/anime/media/{id}
