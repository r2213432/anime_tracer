// Punto de entrada de la SPA: decide qué vista pintar según la URL.
// OJO: en los imports hay que escribir la extensión .js aunque el archivo
// sea .ts. El navegador carga el .js ya compilado.
import { renderSearch } from "./views/search.js";

const app = document.getElementById("app") as HTMLElement;

// Router por hash: lo que va detrás de "#" no llega al servidor, y al cambiar
// se dispara el evento "hashchange" sin recargar la página.
//   #/            -> búsqueda
//   #/anime/21    -> ficha          (más adelante)
//   #/login       -> login/registro (más adelante)
function router(): void {
  // TODO:
  //   1. const ruta = location.hash || "#/";
  //   2. Vaciar app (app.replaceChildren()).
  //   3. Según la ruta, llamar a la vista pasándole app. Para "#/anime/21",
  //      ruta.split("/") te da ["#", "anime", "21"].
  //   4. Ruta desconocida -> la búsqueda.
  // Una cabecera fija (título, enlaces, login) puedes ponerla en index.html,
  // fuera de #app, para no repintarla en cada cambio.
  const ruta = location.hash || "#/";
  app.replaceChildren();
  const partes = ruta.split("/");
  if (partes[1] === "anime" && partes[2]) {
    // Aquí iría la ficha de anime, que aún no existe.
    app.textContent = `Ficha de anime ${partes[2]} (pendiente)`;
  } else if (partes[1] === "login") {
    // Aquí iría la vista de login/registro, que aún no existe.
    app.textContent = "Login/registro (pendiente)";
  } else {
    renderSearch(app);
  }
}

// TODO: llama a router() cuando cambie el hash
// (window.addEventListener) y una vez ahora, para la primera carga.
window.addEventListener("hashchange", router);
router();

