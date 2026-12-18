// Search view: a form, the result list and the details panel.
//
// Security: titles and descriptions come from outside, so they are set with
// textContent, never with innerHTML.
import { searchAnime, nlSearch, type Anime } from "../api.js";
import { renderTracking } from "./tracking.js";

// Last successful search. The variable survives the router clearing the view;
// the sessionStorage copy also survives a page reload (it is deleted when the
// tab is closed).
type Search = { query: string; mode: string; animes: Anime[] };
const SEARCH_KEY = "anime_tracer_last_search";
let lastSearch: Search | null = loadSearch();

// sessionStorage only stores text, hence JSON. The try covers corrupt text or a
// browser that does not allow using the storage.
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
    // Without storage, only the in-memory copy remains.
  }
}

// Renders the view inside "container". Called by the router.
export function renderSearch(container: HTMLElement): void {
  // Elements must be looked up BEFORE the final append, because appending
  // leaves the fragment empty.
  const template = document.getElementById("search-template") as HTMLTemplateElement;
  const fragment = template.content.cloneNode(true) as DocumentFragment;
  const form = fragment.querySelector("form")!;
  const input = fragment.querySelector<HTMLInputElement>('[name="query"]')!;
  const modeSelect = fragment.querySelector<HTMLSelectElement>('[name="mode"]')!;
  const button = fragment.querySelector<HTMLButtonElement>('button[type="submit"]')!;
  const message = fragment.querySelector<HTMLElement>(".js-message")!;
  const results = fragment.querySelector<HTMLElement>(".js-results")!;
  const detail = fragment.querySelector<HTMLElement>(".js-detail")!; // for showDetail

  // When coming back to the view, restore the text, the mode and the results.
  if (lastSearch) {
    input.value = lastSearch.query;
    modeSelect.value = lastSearch.mode;
    results.replaceChildren(...lastSearch.animes.map((anime) => animeCard(anime, detail)));
    if (lastSearch.animes.length === 0) message.textContent = "No results";
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const query = input.value.trim();
    if (!query) {
      message.textContent = "Please enter a search text.";
      return;
    }
    message.textContent = "Searching...";
    results.replaceChildren();
    button.disabled = true;
    try {
      let animes: Anime[];
      if (modeSelect.value === "title") {
        animes = await searchAnime(query);
      } else {
        if (query.length < 10 || query.length > 500) {
          message.textContent = "The description must be between 10 and 500 characters.";
          return;
        }
        animes = await nlSearch(query);
      }
      saveSearch({ query, mode: modeSelect.value, animes });
      if (animes.length === 0) {
        message.textContent = "No results";
      } else {
        message.textContent = "";
        results.replaceChildren(...animes.map((anime) => animeCard(anime, detail)));
      }
    } catch (error) {
      if (error instanceof Error) {
        message.textContent = `Error: ${error.message}`;
      } else {
        message.textContent = "Unknown error";
      }
    } finally {
      button.disabled = false;
    }
  });

  container.append(fragment);
}

// One card per anime. Also used by the lists view.
export function animeCard(anime: Anime, detail: HTMLElement): HTMLElement {
  const t = document.getElementById("card-template") as HTMLTemplateElement;
  const fragment = t.content.cloneNode(true) as DocumentFragment;
  const button = fragment.querySelector<HTMLButtonElement>('button')!;
  const img = fragment.querySelector<HTMLImageElement>("img")!;
  const title = fragment.querySelector<HTMLElement>(".js-title")!;
  const info = fragment.querySelector<HTMLElement>(".js-info")!;
  const score = fragment.querySelector<HTMLElement>(".js-score")!;
  button.addEventListener("click", () => showDetail(anime, detail));
  img.src = anime.image;
  img.alt = anime.title;
  title.textContent = anime.title;
  info.textContent = `${anime.season ?? ""} ${anime.status ?? ""}`.trim();
  score.textContent = anime.score !== null ? `Score: ${anime.score}` : "";
  return button;
}

// Details panel on the right. No backend call is needed: "anime" already has
// every field shown here.
function showDetail(anime: Anime, panel: HTMLElement): void {
  const t = document.getElementById("detail-template") as HTMLTemplateElement;
  const fragment = t.content.cloneNode(true) as DocumentFragment;
  const title = fragment.querySelector<HTMLElement>(".js-title")!;
  const description = fragment.querySelector<HTMLElement>(".js-description")!;
  const img = fragment.querySelector<HTMLImageElement>("img")!;
  const state = fragment.querySelector<HTMLElement>(".js-state")!;
  const episodes = fragment.querySelector<HTMLElement>(".js-episodes")!;
  const rating = fragment.querySelector<HTMLElement>(".js-rating")!;
  const season = fragment.querySelector<HTMLElement>(".js-season")!;
  title.textContent = anime.title;
  description.textContent = anime.description ?? "No description";
  img.src = anime.image;
  img.alt = anime.title;
  state.textContent = anime.status ?? "Unknown";
  episodes.textContent = anime.episodes !== null ? `${anime.episodes}` : "Unknown";
  rating.textContent = anime.score !== null ? `${anime.score}` : "-";
  season.textContent = anime.season ?? "Unknown";
  // Save to list and progress (views/tracking.ts). Not awaited: the panel shows
  // right away and the controls fill in when the data arrives.
  void renderTracking(anime, fragment.querySelector<HTMLElement>(".js-tracking")!);
  panel.replaceChildren(fragment);
  panel.scrollTop = 0; // show the top when opening
}
