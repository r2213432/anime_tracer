// Vista "Mis listas" (#/lists). Usa la plantilla "lists-template".
//
// Aquí se combinan los dos servicios: users-api sabe QUÉ ids hay en cada lista
// (está en la base de datos) y anime-api convierte esos ids en títulos e
// imágenes (están en AniList).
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

// Lista elegida. Fuera de la función para recordarla al volver a la vista.
let selectedId: number | null = null;

export function renderLists(container: HTMLElement): void {
  if (!getToken()) {
    location.hash = "#/login";
    return;
  }

  const template = document.getElementById("lists-template") as HTMLTemplateElement;
  const copia = template.content.cloneNode(true) as DocumentFragment;
  const tabs = copia.querySelector<HTMLElement>(".js-tabs")!;
  const newForm = copia.querySelector<HTMLFormElement>(".js-new-list")!;
  const nameInput = newForm.querySelector<HTMLInputElement>('[name="name"]')!;
  const actions = copia.querySelector<HTMLElement>(".js-actions")!;
  const renameButton = copia.querySelector<HTMLButtonElement>(".js-rename")!;
  const deleteButton = copia.querySelector<HTMLButtonElement>(".js-delete")!;
  const message = copia.querySelector<HTMLElement>(".js-message")!;
  const items = copia.querySelector<HTMLElement>(".js-items")!;
  const detail = copia.querySelector<HTMLElement>(".js-detail")!;

  let current: AnimeList | undefined;
  // Si se pulsa otra lista antes de que llegue la anterior, la respuesta vieja
  // se descarta comparando este número.
  let loads = 0;

  async function refresh(): Promise<void> {
    const load = ++loads;
    message.textContent = "Cargando...";
    items.replaceChildren();
    try {
      const lists = await getLists();
      if (load !== loads) return;
      current = lists.find((list) => list.id === selectedId) ?? lists[0];
      selectedId = current?.id ?? null;
      tabs.replaceChildren(...lists.map(tab));
      // Las listas del sistema no se renombran ni se borran.
      actions.hidden = current?.type !== "custom";
      if (!current) {
        message.textContent = "No tienes listas";
        return;
      }

      const list = current;
      const ids = (await getListItems(list.id)).map((item) => item.anilist_id);
      const animes = await getAnimes(ids);
      if (load !== loads) return;
      message.textContent = animes.length === 0 ? "Esta lista está vacía" : "";
      items.replaceChildren(
        ...animes.map((anime) => {
          const row = document.createElement("div");
          row.className = "flex items-center gap-2";
          const remove = document.createElement("button");
          remove.type = "button";
          remove.className = "rounded border px-2 py-1 text-sm text-red-600";
          remove.textContent = "Quitar";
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

  // Cualquier cambio: se hace en el servidor y se vuelve a pintar desde él.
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
    const name = prompt("Nuevo nombre", list.name)?.trim();
    if (name) void change(() => renameList(list.id, name));
  });

  deleteButton.addEventListener("click", () => {
    const list = current;
    if (list && confirm(`¿Borrar la lista "${list.name}"?`)) {
      void change(() => deleteList(list.id));
    }
  });

  container.append(copia);
  void refresh();
}
