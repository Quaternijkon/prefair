import { Moon, Sparkles, Sun } from "lucide-react";
import { useThemeStore, type ThemeMode } from "../../stores/themeStore";

const labels: Record<ThemeMode, string> = {
  light: "浅色",
  dark: "深色",
  system: "自动",
};

export function ThemeToggle() {
  const { mode, cycleMode } = useThemeStore();
  const Icon = mode === "light" ? Sun : mode === "dark" ? Moon : Sparkles;

  return (
    <button
      type="button"
      onClick={cycleMode}
      className="chrome-icon-button"
      title={`主题: ${labels[mode]}`}
      aria-label={`主题: ${labels[mode]}`}
    >
      <Icon size={18} />
    </button>
  );
}
