// OJO: en los imports hay que escribir la extensión .js aunque el archivo
// sea .ts. El navegador carga el .js ya compilado.
import { searchAnime } from "./api.js";

const app = document.getElementById("app");
if (app) {
  app.textContent = "Anime Tracer";
}

// Ejemplo de uso (bórralo cuando tengas tu primera vista):
// searchAnime("one piece").then(console.log);
void searchAnime;