// Details panel controls: save the anime to a list and record the progress.
// Uses the "tracking-template" template. showDetail renders it inside the panel.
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

// Text shown to the user. A 401 means the token is no longer valid (it expires
// after a day): it is deleted so the login view shows the forms again.
export function errorText(error: unknown): string {
  if (error instanceof ApiError && error.status === 401) {
    clearToken();
    return "Your session has expired. Please log in again.";
  }
  return error instanceof Error ? error.message : "Unknown error";
}

export async function renderTracking(anime: Anime, container: HTMLElement): Promise<void> {
  // Without a session there is nothing to save: just a link to the login view.
  if (!getToken()) {
    const link = document.createElement("a");
    link.href = "#/login";
    link.className = "text-blue-600 underline";
    link.textContent = "Log in to save it";
    container.replaceChildren(link);
    return;
  }

  const template = document.getElementById("tracking-template") as HTMLTemplateElement;
  const fragment = template.content.cloneNode(true) as DocumentFragment;
  const listForm = fragment.querySelector<HTMLFormElement>(".js-list-form")!;
  const listSelect = listForm.querySelector<HTMLSelectElement>('[name="list"]')!;
  const progressForm = fragment.querySelector<HTMLFormElement>(".js-progress-form")!;
  const episodes = progressForm.querySelector<HTMLInputElement>('[name="episodes"]')!;
  const status = progressForm.querySelector<HTMLSelectElement>('[name="status"]')!;
  const removeButton = progressForm.querySelector<HTMLButtonElement>(".js-remove-progress")!;
  const message = fragment.querySelector<HTMLElement>(".js-tracking-message")!;

  // The total caps the field. It may be unknown for airing or unreleased anime.
  if (anime.episodes !== null) episodes.max = String(anime.episodes);

  // All three actions share the same wrapper: notify, disable the button and
  // show the result or the error.
  async function run(button: HTMLButtonElement, done: string, action: () => Promise<unknown>) {
    button.disabled = true;
    message.textContent = "Saving...";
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
    void run(button, "Added to the list", () => addToList(Number(listSelect.value), anime.id));
  });

  progressForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const button = progressForm.querySelector<HTMLButtonElement>('button[type="submit"]')!;
    void run(button, "Progress saved", async () => {
      await saveProgress(anime.id, Number(episodes.value), status.value as WatchStatus);
      removeButton.hidden = false;
    });
  });

  removeButton.addEventListener("click", () => {
    void run(removeButton, "Tracking removed", async () => {
      await deleteProgress(anime.id);
      episodes.value = "0";
      status.value = "watching";
      removeButton.hidden = true;
    });
  });

  container.replaceChildren(fragment);

  // Requested after rendering, so the slot is not left empty meanwhile.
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
