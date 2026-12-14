// SPA entry point: decides which view to render based on the URL.
// Imports need the .js extension even though the source file is .ts, because the
// browser loads the compiled .js.
import { renderSearch } from "./views/search.js";
import { renderLogin } from "./views/login.js";
import { renderLists } from "./views/lists.js";
import { updateProfileLink } from "./views/profile.js";
const app = document.getElementById("app") as HTMLElement;

// Hash router: whatever follows "#" never reaches the server, and changing it
// fires "hashchange" without reloading the page.
//   #/            -> search
//   #/anime/21    -> anime details  (placeholder: details are shown in the panel)
//   #/login       -> log in / sign up
//   #/lists       -> my lists (requires a session)
function router(): void {
  const route = location.hash || "#/";
  app.replaceChildren();
  void updateProfileLink();
  const parts = route.split("/");
  if (parts[1] === "anime" && parts[2]) {
    // This page does not exist yet.
    app.textContent = `Anime details ${parts[2]} (coming soon)`;
  } else if (parts[1] === "login") {
    renderLogin(app);
  } else if (parts[1] === "lists") {
    renderLists(app);
  } else {
    renderSearch(app);
  }
}

window.addEventListener("hashchange", router);
router();
