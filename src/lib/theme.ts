/**
 * Theme choice, per device.
 *
 * One key in localStorage. No key means "follow the system", and that stays live:
 * a system switch flips the page without a reload until the user picks a theme.
 * The same rules run in the pre-hydration script in __root.tsx, so the first paint
 * is already the right theme; keep the two in step if this ever changes.
 */
export type Theme = "light" | "dark";

export const THEME_KEY = "engmousa-theme";

export function readStoredTheme(): Theme | null {
  try {
    const v = localStorage.getItem(THEME_KEY);
    return v === "light" || v === "dark" ? v : null;
  } catch {
    return null;
  }
}

export function systemTheme(): Theme {
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function currentTheme(): Theme {
  return readStoredTheme() ?? systemTheme();
}

/** Paint the theme on <html>. Also drives `color-scheme` for native controls. */
export function applyTheme(theme: Theme) {
  const root = document.documentElement;
  root.classList.toggle("dark", theme === "dark");
  root.style.colorScheme = theme;
  root.dataset["theme"] = theme;
}

export function setTheme(theme: Theme) {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    /* private mode: the choice lasts for this page only */
  }
  applyTheme(theme);
}

/** Back to following the system. */
export function clearTheme() {
  try {
    localStorage.removeItem(THEME_KEY);
  } catch {
    /* ignore */
  }
  applyTheme(systemTheme());
}

/** Live system following, but only while the user has not chosen. */
export function watchSystemTheme(): () => void {
  const mq = window.matchMedia?.("(prefers-color-scheme: dark)");
  if (!mq) return () => {};
  const onChange = () => {
    if (!readStoredTheme()) applyTheme(systemTheme());
  };
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}
