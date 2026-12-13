// Punto de entrada de la SPA: decide qué vista pintar según la URL.
// OJO: en los imports hay que escribir la extensión .js aunque el archivo
// sea .ts. El navegador carga el .js ya compilado.
import { renderSearch } from "./views/search.js";
import { renderLogin } from "./views/login.js";
import { renderLists } from "./views/lists.js";
const app = document.getElementById("app") as HTMLElement;

// Router por hash: lo que va detrás de "#" no llega al servidor, y al cambiar
// se dispara el evento "hashchange" sin recargar la página.
//   #/            -> búsqueda
//   #/anime/21    -> ficha          (opcional: la ficha ya sale en el panel)
//   #/login       -> login/registro
//   #/lists       -> mis listas (pide sesión)
function router(): void {
  const ruta = location.hash || "#/";
  app.replaceChildren();
  const partes = ruta.split("/");
  if (partes[1] === "anime" && partes[2]) {
    // Aquí iría la ficha de anime, que aún no existe.
    app.textContent = `Ficha de anime ${partes[2]} (pendiente)`;
  } else if (partes[1] === "login") {
    renderLogin(app);
  } else if (partes[1] === "lists") {
    renderLists(app);
  } else {
    renderSearch(app);
  }
}

window.addEventListener("hashchange", router);
router();

