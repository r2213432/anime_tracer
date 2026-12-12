// Vista de búsqueda: un formulario y una rejilla de tarjetas.
//
// Seguridad: los títulos y descripciones vienen de fuera. Crea los elementos
// con document.createElement y pon el texto con textContent, nunca innerHTML
// con datos dentro.
//
// Tailwind: el estilo se pone con clases, p. ej.
//     el.className = "rounded-lg p-4 shadow";
// Escribe cada clase ENTERA. Si la construyes a trozos (`p-${n}`), Tailwind
// no la encuentra y no genera su CSS.
import { searchAnime, nlSearch, type Anime } from "../api.js";

// Pinta la vista dentro de "container". La llama el router.
export function renderSearch(container: HTMLElement): void {
  // TODO:
  //   1. Crear un <form> con: un input (o textarea) para el texto, algo para
  //      elegir el modo ("por título" o "por descripción"), y un botón.
  //   2. Crear un <p> para mensajes y un <div> para los resultados.
  //   3. container.append(...)
  //   4. form.addEventListener("submit", async (event) => { ... })
  //        - event.preventDefault()  (si no, el navegador recarga la página)
  //        - lee el texto con trim(); si está vacío, avisa y sal.
  //          Por descripción el backend exige entre 10 y 200 caracteres.
  //        - muestra "Buscando..." y desactiva el botón (la búsqueda por
  //          descripción tarda unos segundos, y así no se gasta cuota de más)
  //        - llama a searchAnime o nlSearch según el modo, dentro de try
  //        - lista vacía -> "Sin resultados"
  //        - si no: resultados.replaceChildren(...lista.map(animeCard))
  //        - catch: muestra error.message
  //        - finally: reactiva el botón
  //
  // Para la rejilla, en el <div> de resultados:
  //     "grid grid-cols-2 md:grid-cols-4 gap-4"
  //   = rejilla, 2 columnas, 4 a partir de pantallas medianas, con separación.
}

// Una tarjeta por anime.
function animeCard(anime: Anime): HTMLElement {
  // TODO:
  //   - un <a href={`#/anime/${anime.id}`}> que envuelva todo (lleva a la ficha)
  //   - <img> con src = anime.imagen y alt = anime.titulo
  //   - el título, y debajo temporada y estado (distinguen las temporadas)
  //   - puntuacion y temporada pueden ser null: no pintes "null"
  //   - estado llega en inglés (FINISHED, RELEASING, NOT_YET_RELEASED,
  //     CANCELLED, HIATUS): tradúcelo con un objeto Record<string, string>
  throw new Error("animeCard sin implementar");
}
