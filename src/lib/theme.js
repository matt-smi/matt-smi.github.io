const KEY = "theme";
const listeners = new Set();

// Runs inline in <head>, before first paint, so a saved theme never flashes.
export const themeScript = `try{var t=localStorage.getItem("${KEY}");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`;

export const getTheme = () => document.documentElement.dataset.theme ?? "system";

function applyTheme(theme) {
  if (theme === "light" || theme === "dark") {
    document.documentElement.dataset.theme = theme;
  } else {
    delete document.documentElement.dataset.theme;
  }
  listeners.forEach((listener) => listener());
}

// Starts with the opposite of the system theme, so the first click always
// visibly changes something.
export function cycleTheme() {
  const system = matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
  const opposite = system === "dark" ? "light" : "dark";
  const next = { system: opposite, [opposite]: system, [system]: "system" }[
    getTheme()
  ];

  try {
    if (next === "system") localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, next);
  } catch {
    // Storage is blocked: the choice still applies until reload.
  }
  applyTheme(next);
}

export function subscribeTheme(listener) {
  const onStorage = (event) => {
    if (event.key === KEY || event.key === null) applyTheme(event.newValue);
  };
  listeners.add(listener);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}
