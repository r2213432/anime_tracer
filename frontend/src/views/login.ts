// Log in and sign up view (#/login). Uses the "login-template" template.
// Network logic lives in auth.ts: this file only reads the forms, shows errors
// and switches screens.
import { login, signup, logout, getToken } from "../auth.js";

async function handleSubmit(
  event: Event,
  action: (name: string, password: string) => Promise<unknown>,
): Promise<unknown> {
  event.preventDefault();
  const form = event.currentTarget as HTMLFormElement;
  const nameInput = form.querySelector<HTMLInputElement>("input[name=name]");
  const passwordInput = form.querySelector<HTMLInputElement>(
    "input[name=password]",
  );
  const errorP = form.querySelector(".js-message") as HTMLParagraphElement;
  errorP.textContent = "";
  if (!nameInput || !passwordInput) return;
  const name = nameInput.value.trim();
  const password = passwordInput.value;
  const submitBtn = form.querySelector<HTMLButtonElement>(
    "button[type=submit]",
  );
  if (!submitBtn) return;
  submitBtn.disabled = true;
  try {
    await action(name, password);
    location.hash = "#/";
  } catch (error) {
    errorP.textContent =
      error instanceof Error ? error.message : "Unknown error";
    console.error("Unknown error:", error);
  } finally {
    submitBtn.disabled = false;
  }
}

// Renders the view inside "container". Called by the router.
export function renderLogin(container: HTMLElement): void {
  const t = document.getElementById("login-template") as HTMLTemplateElement;
  const fragment = t.content.cloneNode(true) as DocumentFragment;
  const loginForm = fragment.querySelector(".js-login") as HTMLFormElement;
  const signupForm = fragment.querySelector(".js-signup") as HTMLFormElement;
  if (getToken()) {
    // Already logged in: only show the log out button.
    const logoutBtn = document.createElement("button");
    logoutBtn.textContent = "Log out";
    logoutBtn.className = "rounded bg-blue-500 px-4 py-1 text-white";
    logoutBtn.addEventListener("click", async () => {
      await logout();
      // We are already on #/login: assigning the same hash does not fire
      // "hashchange", so the view is repainted by hand to show the forms.
      container.replaceChildren();
      renderLogin(container);
    });
    container.append(logoutBtn);
  } else {
    // No session: show the forms.
    loginForm.addEventListener("submit", (event) => handleSubmit(event, login));
    signupForm.addEventListener("submit", (event) =>
      handleSubmit(event, signup),
    );
    container.append(fragment);
  }
}
