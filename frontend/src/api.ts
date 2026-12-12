// Todo lo que habla con el backend. Las vistas NO usan fetch directamente.
// Las rutas son relativas y pasan por el gateway: /api/users/... y /api/anime/...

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

// TODO: una función común para todas las llamadas:
//   async function request<T>(url: string, options: RequestInit = {}): Promise<T>
// <T> es un "tipo comodín": quien la llama dice qué espera recibir,
// p. ej. request<Anime[]>(...).
//
// Pasos:
//   1. res = await fetch(url, { ...options, headers }). En headers junta
//      authHeaders() (de "./auth.js"), y "Content-Type": "application/json"
//      si hay body.
//   2. Si !res.ok, lanza un Error con un mensaje para el usuario. Cada
//      servicio manda el error de una forma:
//        users-api  -> { code, error: "texto" }
//        anime-api  -> { detail: "texto" }   (en un 422, detail es un array)
//      res.json() puede fallar (p. ej. un 502 de nginx es HTML): usa try.
//   3. Si res.status === 204 no hay cuerpo (logout, borrados): no llames a json().
//   4. return await res.json() as T.

// Ya funciona. Cuando tengas request(), déjala en una línea.
export async function searchAnime(query: string): Promise<Anime[]> {
  const res = await fetch(`/api/anime/search?q=${encodeURIComponent(query)}`);
  if (!res.ok) throw new Error(`Error ${res.status}`);
  return res.json();
}

// POST /api/anime/nl-search con { description } como JSON.
export async function nlSearch(description: string): Promise<Anime[]> {
  // TODO: con request() son pocas líneas. method: "POST" y
  // body: JSON.stringify(...). El nombre del campo debe ser "description".
  throw new Error("nlSearch sin implementar");
}

// La ficha (getAnime) la añadirás cuando hagas esa vista: GET /api/anime/media/{id}
