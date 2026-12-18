// Everything that shows who is logged in: the sidebar avatar and the profile
// panel of #/login.
import { getMe, getToken, logout, updateAvatar, type AuthUser } from "../auth.js";
import { errorText } from "./tracking.js";

// The router asks for the user on every page change, so the answer is kept
// while the token stays the same.
let cache: { token: string; user: Promise<AuthUser> } | null = null;

function currentUser(token: string): Promise<AuthUser> {
  if (cache?.token !== token) {
    const user = getMe();
    cache = { token, user };
    // A failed request must not stay cached.
    user.catch(() => (cache = null));
  }
  return cache.user;
}

// The user's picture, or the default icon if there is none or it fails to load.
// onError lets the caller tell the user why the icon is showing instead.
function avatar(user: AuthUser | null, className: string, onError?: () => void): Node {
  if (!user?.avatar_url) return document.createTextNode("👤");
  const img = document.createElement("img");
  img.src = user.avatar_url;
  img.alt = user.name;
  img.className = `rounded-full object-cover ${className}`;
  img.addEventListener("error", () => {
    img.replaceWith("👤");
    onError?.();
  });
  return img;
}

export async function updateProfileLink(): Promise<void> {
  const link = document.getElementById("profile-link") as HTMLAnchorElement;
  const token = getToken();
  let user: AuthUser | null = null;
  if (token) {
    try {
      user = await currentUser(token);
    } catch (error) {
      errorText(error); // on 401 it discards the token
    }
  }
  // Someone else logged in while waiting: their own call repaints the link.
  if (getToken() !== null && getToken() !== token) return;
  // Logged out meanwhile, or the token was just discarded.
  if (getToken() === null) user = null;
  link.replaceChildren(avatar(user, "h-14 w-14"));
  link.setAttribute("aria-label", user ? `Profile of ${user.name}` : "Log in");
}

export async function renderProfile(container: HTMLElement, onLogout: () => void): Promise<void> {
  const template = document.getElementById("profile-template") as HTMLTemplateElement;
  const fragment = template.content.cloneNode(true) as DocumentFragment;
  const picture = fragment.querySelector<HTMLElement>(".js-avatar")!;
  const name = fragment.querySelector<HTMLElement>(".js-name")!;
  const since = fragment.querySelector<HTMLElement>(".js-since")!;
  const message = fragment.querySelector<HTMLElement>(".js-message")!;

  fragment.querySelector(".js-logout")!.addEventListener("click", async () => {
    await logout();
    onLogout();
  });
  const form = fragment.querySelector<HTMLFormElement>(".js-avatar-form")!;
  const input = form.querySelector<HTMLInputElement>('[name="avatar_url"]')!;
  const button = form.querySelector<HTMLButtonElement>("button")!;

  function show(user: AuthUser): void {
    picture.replaceChildren(
      avatar(user, "h-32 w-32", () => {
        message.textContent = "The picture could not be loaded. Check that the URL points directly to an image.";
      }),
    );
    input.value = user.avatar_url ?? "";
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    button.disabled = true;
    message.textContent = "";
    try {
      const user = await updateAvatar(input.value.trim());
      cache = { token: getToken()!, user: Promise.resolve(user) };
      show(user);
      void updateProfileLink();
    } catch (error) {
      message.textContent = errorText(error);
      if (!getToken()) onLogout();
    } finally {
      button.disabled = false;
    }
  });

  container.replaceChildren(fragment);

  try {
    const user = await currentUser(getToken()!);
    show(user);
    name.textContent = user.name;
    if (user.created_at) {
      since.textContent = `Member since ${new Date(user.created_at).toLocaleDateString("en-GB", { dateStyle: "long" })}`;
    }
  } catch (error) {
    message.textContent = errorText(error);
    // With an expired session there is no token left: show the forms.
    if (!getToken()) onLogout();
  }
}
