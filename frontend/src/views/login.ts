// Vista de login y registro (#/login). Usa la plantilla "login-template".
// La lógica de red está en auth.ts: aquí solo se leen los formularios, se
// muestran errores y se cambia de pantalla.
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
      error instanceof Error ? error.message : "Error desconocido";
    console.error("Error desconocido:", error);
  } finally {
    submitBtn.disabled = false;
  }
}
// Pinta la vista dentro de "container". La llama el router.

export function renderLogin(container: HTMLElement): void {
  // Pasos:
  //   1. Clonar "login-template", igual que en renderSearch.
  //   2. Localizar los DOS formularios y el <p> de errores. Dales algo que los
  //      distinga (class="js-login" y class="js-signup"): querySelector("form")
  //      devolvería siempre el primero.
  //   3. Si ya hay sesión (getToken() no es null), en vez de los formularios
  //      basta un botón "Cerrar sesión" que llame a logout().
  //   4. submit de cada formulario:
  //        - event.preventDefault()
  //        - leer name y password (.value; a la contraseña NO le hagas trim)
  //        - desactivar el botón
  //        - try: await login(...) o signup(...), y luego location.hash = "#/"
  //        - catch: mostrar error.message
  //        - finally: reactivar el botón
  //      Los dos hacen lo mismo salvo la función: una sola función auxiliar que
  //      reciba el formulario y la acción te evita copiarlo.
  //   5. container.append(copia)
  const t = document.getElementById("login-template") as HTMLTemplateElement;
  const copia = t.content.cloneNode(true) as DocumentFragment;
  const loginForm = copia.querySelector(".js-login") as HTMLFormElement;
  const signupForm = copia.querySelector(".js-signup") as HTMLFormElement;
  if (getToken()) {
    // Ya hay sesión: solo mostrar botón de logout.
    const logoutBtn = document.createElement("button");
    logoutBtn.textContent = "Cerrar sesión";
    logoutBtn.className = "rounded bg-blue-500 px-4 py-1 text-white";
    logoutBtn.addEventListener("click", async () => {
      await logout();
      // Ya estamos en #/login: asignar el mismo hash no dispara "hashchange",
      // así que se repinta la vista a mano y aparecen los formularios.
      container.replaceChildren();
      renderLogin(container);
    });
    container.append(logoutBtn);
  } else {
    // No hay sesión: mostrar formularios.
    loginForm.addEventListener("submit", (event) => handleSubmit(event, login));
    signupForm.addEventListener("submit", (event) =>
      handleSubmit(event, signup),
    );
    container.append(copia);
  }
}
