import { beforeEach, describe, expect, it } from "vitest";
import { applyTheme, resolveThemeClass, useThemeStore } from "./themeStore";

describe("themeStore", () => {
  beforeEach(() => {
    window.localStorage?.clear?.();
    document.documentElement.className = "";
    useThemeStore.setState({ mode: "system" });
  });

  it("applies dark and light classes to the document root", () => {
    applyTheme("dark");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(document.documentElement.dataset.theme).toBe("dark");

    applyTheme("light");
    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(document.documentElement.dataset.theme).toBe("light");
  });

  it("cycles through light, dark, and system modes", () => {
    expect(resolveThemeClass("system", false)).toBe("light");
    expect(resolveThemeClass("system", true)).toBe("dark");

    useThemeStore.getState().setMode("light");
    expect(useThemeStore.getState().mode).toBe("light");

    useThemeStore.getState().setMode("dark");
    expect(useThemeStore.getState().mode).toBe("dark");
  });
});
