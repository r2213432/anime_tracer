// Controles de la ficha: guardar el anime en una lista y apuntar el progreso.
// Usa la plantilla "tracking-template". showDetail lo pinta dentro de la ficha.
import {
  ApiError,
  addToList,
  deleteProgress,
  getLists,
  getProgress,
  saveProgress,
  type Anime,
  type WatchStatus,
} from "../api.js";
import { clearToken, getToken } from "../auth.js";

// Texto para el usuario. Un 401 significa que el token ya no vale (caduca en un
// día): se borra, para que la vista de login vuelva a mostrar los formularios.
export function errorText(error: unknown): string {
  if (error instanceof ApiError && error.status === 401) {
    clearToken();
    return "Tu sesión ha caducado. Vuelve a entrar.";
  }
  return error instanceof Error ? error.message : "Error desconocido";
}

export async function renderTracking(anime: Anime, container: HTMLElement): Promise<void> {
  // Sin sesión no hay nada que guardar: solo un enlace al login.
  if (!getToken()) {
    const link = document.createElement("a");
    link.href = "#/login";
    link.className = "text-blue-600 underline";
    link.textContent = "Inicia sesión para guardarlo";
    container.replaceChildren(link);
    return;
  }

  const template = document.getElementById("tracking-template") as HTMLTemplateElement;
  const copia = template.content.cloneNode(true) as DocumentFragment;
  const listForm = copia.querySelector<HTMLFormElement>(".js-list-form")!;
  const listSelect = listForm.querySelector<HTMLSelectElement>('[name="list"]')!;
  const progressForm = copia.querySelector<HTMLFormElement>(".js-progress-form")!;
  const episodes = progressForm.querySelector<HTMLInputElement>('[name="episodes"]')!;
  const status = progressForm.querySelector<HTMLSelectElement>('[name="status"]')!;
  const removeButton = progressForm.querySelector<HTMLButtonElement>(".js-remove-progress")!;
  const message = copia.querySelector<HTMLElement>(".js-tracking-message")!;

  // El total limita el campo. En emisión o sin estrenar puede no conocerse.
  if (anime.episodios !== null) episodes.max = String(anime.episodios);

  // Las tres acciones hacen lo mismo alrededor: avisar, desactivar el botón y
  // mostrar el resultado o el error.
  async function run(button: HTMLButtonElement, done: string, action: () => Promise<unknown>) {
    button.disabled = true;
    message.textContent = "Guardando...";
    try {
      await action();
      message.textContent = done;
    } catch (error) {
      message.textContent = errorText(error);
    } finally {
      button.disabled = false;
    }
  }

  listForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const button = listForm.querySelector<HTMLButtonElement>("button")!;
    void run(button, "Añadido a la lista", () => addToList(Number(listSelect.value), anime.id));
  });

  progressForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const button = progressForm.querySelector<HTMLButtonElement>('button[type="submit"]')!;
    void run(button, "Progreso guardado", async () => {
      await saveProgress(anime.id, Number(episodes.value), status.value as WatchStatus);
      removeButton.hidden = false;
    });
  });

  removeButton.addEventListener("click", () => {
    void run(removeButton, "Seguimiento quitado", async () => {
      await deleteProgress(anime.id);
      episodes.value = "0";
      status.value = "watching";
      removeButton.hidden = true;
    });
  });

  container.replaceChildren(copia);

  // Se pide después de pintar, para no dejar el hueco vacío mientras tanto.
  try {
    const [lists, progress] = await Promise.all([getLists(), getProgress(anime.id)]);
    listSelect.replaceChildren(...lists.map((list) => new Option(list.name, String(list.id))));
    if (progress) {
      episodes.value = String(progress.episodes_watched);
      status.value = progress.status;
      removeButton.hidden = false;
    }
  } catch (error) {
    message.textContent = errorText(error);
  }
}
