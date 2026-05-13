import { create } from "zustand";

export type ThemeMode = "light" | "dark" | "system";

interface ThemeState {
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
  cycleMode: () => void;
}

const storageKey = "pairwise-theme-mode";

export const useThemeStore = create<ThemeState>((set, get) => ({
  mode: readStoredMode(),
  setMode: (mode) => {
    getStorage()?.setItem(storageKey, mode);
    applyTheme(mode);
    set({ mode });
  },
  cycleMode: () => {
    const next: Record<ThemeMode, ThemeMode> = {
      light: "dark",
      dark: "system",
      system: "light",
    };
    get().setMode(next[get().mode]);
  },
}));

export function resolveThemeClass(mode: ThemeMode, prefersDark: boolean): "light" | "dark" {
  if (mode === "system") return prefersDark ? "dark" : "light";
  return mode;
}

export function applyTheme(mode: ThemeMode): void {
  if (typeof document === "undefined") return;
  const prefersDark = typeof window !== "undefined" && typeof window.matchMedia === "function"
    ? window.matchMedia("(prefers-color-scheme: dark)").matches
    : false;
  const resolved = resolveThemeClass(mode, prefersDark);
  document.documentElement.classList.toggle("dark", resolved === "dark");
  document.documentElement.dataset.theme = resolved;
  document.documentElement.dataset.themeMode = mode;
}

function readStoredMode(): ThemeMode {
  const stored = getStorage()?.getItem(storageKey);
  if (stored === "light" || stored === "dark" || stored === "system") return stored;
  return "system";
}

function getStorage(): Storage | null {
  if (typeof window === "undefined") return null;

  try {
    const storage = window.localStorage;
    if (
      typeof storage?.getItem !== "function" ||
      typeof storage?.setItem !== "function"
    ) {
      return null;
    }
    return storage;
  } catch {
    return null;
  }
}
