// Las llamadas van al gateway con rutas relativas: /api/users/... y /api/anime/...
export async function searchAnime(query: string): Promise<unknown> {
  const res = await fetch(`/api/anime/search?q=${encodeURIComponent(query)}`);
  if (!res.ok) throw new Error(`Error ${res.status}`);
  return res.json();
}