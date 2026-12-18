// "My lists" view (#/lists). Uses the "lists-template" template.
//
// It combines both services: users-api knows WHICH ids are in each list (stored
// in its database) and anime-api turns those ids into titles and images (which
// live in AniList).
import {
  createList,
  deleteList,
  getAnimes,
  getListItems,
  getLists,
  removeFromList,
  renameList,
  type AnimeList,
} from "../api.js";
import { getToken } from "../auth.js";
import { animeCard } from "./search.js";
import { errorText } from "./tracking.js";

// Selected list. Kept outside the function to remember it when coming back.
let selectedId: number | null = null;

export function renderLists(container: HTMLElement): void {
  if (!getToken()) {
    location.hash = "#/login";
    return;
  }

  const template = document.getElementById("lists-template") as HTMLTemplateElement;
  const fragment = template.content.cloneNode(true) as DocumentFragment;
  const tabs = fragment.querySelector<HTMLElement>(".js-tabs")!;
  const newForm = fragment.querySelector<HTMLFormElement>(".js-new-list")!;
  const nameInput = newForm.querySelector<HTMLInputElement>('[name="name"]')!;
  const actions = fragment.querySelector<HTMLElement>(".js-actions")!;
  const renameButton = fragment.querySelector<HTMLButtonElement>(".js-rename")!;
  const deleteButton = fragment.querySelector<HTMLButtonElement>(".js-delete")!;
  const message = fragment.querySelector<HTMLElement>(".js-message")!;
  const items = fragment.querySelector<HTMLElement>(".js-items")!;
  const detail = fragment.querySelector<HTMLElement>(".js-detail")!;

  let current: AnimeList | undefined;
  // If another list is clicked before the previous one arrives, the stale
  // response is discarded by comparing this counter.
  let loads = 0;

  async function refresh(): Promise<void> {
    const load = ++loads;
    message.textContent = "Loading...";
    items.replaceChildren();
    try {
      const lists = await getLists();
      if (load !== loads) return;
      current = lists.find((list) => list.id === selectedId) ?? lists[0];
      selectedId = current?.id ?? null;
      tabs.replaceChildren(...lists.map(tab));
      // System lists cannot be renamed or deleted.
      actions.hidden = current?.type !== "custom";
      if (!current) {
        message.textContent = "You have no lists";
        return;
      }

      const list = current;
      const ids = (await getListItems(list.id)).map((item) => item.anilist_id);
      const animes = await getAnimes(ids);
      if (load !== loads) return;
      message.textContent = animes.length === 0 ? "This list is empty" : "";
      items.replaceChildren(
        ...animes.map((anime) => {
          const row = document.createElement("div");
          row.className = "flex items-center gap-2";
          const remove = document.createElement("button");
          remove.type = "button";
          remove.className = "rounded border px-2 py-1 text-sm text-red-600";
          remove.textContent = "Remove";
          remove.addEventListener("click", () => {
            void change(() => removeFromList(list.id, anime.id));
          });
          row.append(animeCard(anime, detail), remove);
          return row;
        }),
      );
    } catch (error) {
      if (load === loads) message.textContent = errorText(error);
    }
  }

  // Any change is made on the server and the view is repainted from it.
  async function change(action: () => Promise<unknown>): Promise<void> {
    try {
      await action();
      await refresh();
    } catch (error) {
      message.textContent = errorText(error);
    }
  }

  function tab(list: AnimeList): HTMLElement {
    const button = document.createElement("button");
    button.type = "button";
    button.className =
      list.id === selectedId
        ? "rounded-full bg-blue-500 px-3 py-1 text-white"
        : "rounded-full bg-slate-200 px-3 py-1";
    button.textContent = `${list.name} (${list.item_count ?? 0})`;
    button.addEventListener("click", () => {
      selectedId = list.id;
      void refresh();
    });
    return button;
  }

  newForm.addEventListener("submit", (event) => {
    event.preventDefault();
    void change(async () => {
      const created = await createList(nameInput.value.trim());
      selectedId = created.id;
      nameInput.value = "";
    });
  });

  renameButton.addEventListener("click", () => {
    const list = current;
    if (!list) return;
    const name = prompt("New name", list.name)?.trim();
    if (name) void change(() => renameList(list.id, name));
  });

  deleteButton.addEventListener("click", () => {
    const list = current;
    if (list && confirm(`Delete the list "${list.name}"?`)) {
      void change(() => deleteList(list.id));
    }
  });

  container.append(fragment);
  void refresh();
}
