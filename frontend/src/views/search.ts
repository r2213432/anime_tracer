// Vista de búsqueda: un formulario, la lista de resultados y la ficha.
//
// Seguridad: los títulos y descripciones vienen de fuera. Crea los elementos
// con document.createElement y pon el texto con textContent, nunca innerHTML
// con datos dentro.
//
// Tailwind: escribe cada clase ENTERA. Si la construyes a trozos (`p-${n}`),
// no la encuentra y no genera su CSS.
import { searchAnime, nlSearch, type Anime } from "../api.js";
import { renderTracking } from "./tracking.js";

// Última búsqueda correcta. La variable sobrevive cuando el router borra la
// vista; la copia en sessionStorage sobrevive además a recargar la página (se
// borra al cerrar la pestaña).
type Search = { query: string; mode: string; animes: Anime[] };
const SEARCH_KEY = "anime_tracer_last_search";
let lastSearch: Search | null = loadSearch();

// sessionStorage solo guarda texto: se convierte con JSON. El try cubre un
// texto corrupto o un navegador que no deje usar el almacenamiento.
function loadSearch(): Search | null {
  try {
    return JSON.parse(sessionStorage.getItem(SEARCH_KEY) ?? "null") as Search | null;
  } catch {
    return null;
  }
}

function saveSearch(search: Search): void {
  lastSearch = search;
  try {
    sessionStorage.setItem(SEARCH_KEY, JSON.stringify(search));
  } catch {
    // Sin almacenamiento, queda solo la copia en memoria.
  }
}

// Pinta la vista dentro de "container". La llama el router.
export function renderSearch(container: HTMLElement): void {
  // El HTML y sus clases están en index.html: aquí se copia la plantilla y se
  // localizan las piezas. Hay que buscarlas ANTES del append del final, porque
  // entonces "copia" se queda vacía. El "!" promete a TS que el elemento existe.
  const template = document.getElementById("search-template") as HTMLTemplateElement;
  const copia = template.content.cloneNode(true) as DocumentFragment;
  const form = copia.querySelector("form")!;
  const input = copia.querySelector<HTMLInputElement>('[name="query"]')!;
  const modeSelect = copia.querySelector<HTMLSelectElement>('[name="mode"]')!;
  const button = copia.querySelector<HTMLButtonElement>('button[type="submit"]')!;
  const message = copia.querySelector<HTMLElement>(".js-message")!;
  const results = copia.querySelector<HTMLElement>(".js-results")!;
  const detail = copia.querySelector<HTMLElement>(".js-detail")!; // para showDetail

  // Al volver a la vista, restaura el texto, el modo y los resultados.
  if (lastSearch) {
    input.value = lastSearch.query;
    modeSelect.value = lastSearch.mode;
    results.replaceChildren(...lastSearch.animes.map((anime) => animeCard(anime, detail)));
    if (lastSearch.animes.length === 0) message.textContent = "Sin resultados";
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const query = input.value.trim();
    if (!query) {
      message.textContent = "Por favor, ingrese un texto de búsqueda.";
      return;
    }
    message.textContent = "Buscando...";
    results.replaceChildren();
    button.disabled = true;
    try {
      let animes: Anime[];
      if (modeSelect.value === "title") {
        animes = await searchAnime(query);
      } else {
        if (query.length < 10 || query.length > 500) {
          message.textContent = "La descripción debe tener entre 10 y 500 caracteres.";
          return;
        }
        animes = await nlSearch(query);
      }
      saveSearch({ query, mode: modeSelect.value, animes });
      if (animes.length === 0) {
        message.textContent = "Sin resultados";
      } else {
        message.textContent = "";
        results.replaceChildren(...animes.map((anime) => animeCard(anime, detail)));
      }
    } catch (error) {
      if (error instanceof Error) {
        message.textContent = `Error: ${error.message}`;
      } else {
        message.textContent = "Error desconocido";
      }
    } finally {
      button.disabled = false;
    }
  });

  container.append(copia);
}

// Una tarjeta por anime. La usan también las listas.
export function animeCard(anime: Anime, detail: HTMLElement): HTMLElement {
  // Fila como en el prototipo (imagen a la izquierda, nombre al lado):
  //   card:  "flex items-center gap-4 rounded-lg border p-2 hover:bg-slate-100"
  //   img:   "w-16 h-24 rounded object-cover"
  //   title: "font-bold"          info y score: "text-sm text-slate-500"
  // Para poner título, info y score en columna, mételos en un <div>: con
  // "flex" en la tarjeta, cada hijo directo ocupa una columna.
  const t = document.getElementById("card-template") as HTMLTemplateElement;
  const copia = t.content.cloneNode(true) as DocumentFragment;
  const button = copia.querySelector<HTMLButtonElement>('button')!;
  const img = copia.querySelector<HTMLImageElement>("img")!;
  const title = copia.querySelector<HTMLElement>(".js-title")!;
  const info = copia.querySelector<HTMLElement>(".js-info")!;
  const score = copia.querySelector<HTMLElement>(".js-score")!;
  // "detail" es el panel que renderSearch pasó como parámetro. La función del
  // clic lo recuerda, igual que recuerda "anime".
  button.addEventListener("click", () => showDetail(anime, detail));
  img.src = anime.imagen;
  img.alt = anime.titulo;
  title.textContent = anime.titulo;
  info.textContent = `${anime.temporada ?? ""} ${anime.estado ?? ""}`.trim();
  score.textContent = anime.puntuacion !== null ? `Puntuación: ${anime.puntuacion}` : "";
  return button;
}

// Ficha en el panel derecho (prototipo): nombre, descripción, imagen grande y
// debajo estado, episodios, nota y temporada.
//
// El panel es la variable "detail" de renderSearch.
// No hace falta pedir nada al backend: "anime" ya trae todos esos campos.
//   - panel.replaceChildren(...) con los elementos nuevos
//   - descripción con textContent y la clase "whitespace-pre-line" (respeta
//     los saltos de línea); puede ser null
//   - los cuatro datos: un <div> con "grid grid-cols-2 gap-2"
//   - panel: "rounded-xl bg-slate-200 p-4"
// Para abrirla: en la tarjeta, cambia el <a> por un <button type="button">
// (con "w-full text-left") y añade un "click" que llame a esta función.
function showDetail(anime: Anime, panel: HTMLElement): void {
  const t = document.getElementById("detail-template") as HTMLTemplateElement;
  const copia = t.content.cloneNode(true) as DocumentFragment;
  const title = copia.querySelector<HTMLElement>(".js-title")!;
  const description = copia.querySelector<HTMLElement>(".js-description")!;
  const img = copia.querySelector<HTMLImageElement>("img")!;
  const estado = copia.querySelector<HTMLElement>(".js-state")!;
  const episodios = copia.querySelector<HTMLElement>(".js-episodes")!;
  const puntuacion = copia.querySelector<HTMLElement>(".js-rating")!;
  const temporada = copia.querySelector<HTMLElement>(".js-season")!;
  title.textContent = anime.titulo;
  description.textContent = anime.descripcion ?? "Sin descripción";
  img.src = anime.imagen;
  img.alt = anime.titulo;
  estado.textContent = anime.estado ?? "Desconocido";
  episodios.textContent = anime.episodios !== null ? `${anime.episodios}` : "Desconocidos";
  puntuacion.textContent = anime.puntuacion !== null ? `${anime.puntuacion}` : "-";
  temporada.textContent = anime.temporada ?? "Desconocida";
  // Guardar en lista y progreso (views/tracking.ts). No se espera con await:
  // la ficha se ve ya y los controles se completan al llegar los datos.
  void renderTracking(anime, copia.querySelector<HTMLElement>(".js-tracking")!);
  panel.replaceChildren(copia);
  panel.scrollTop = 0; // al abrir, que se vea el principio
}
