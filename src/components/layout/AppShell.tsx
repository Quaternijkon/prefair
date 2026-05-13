import { Sidebar } from "./Sidebar";
import { Header } from "./Header";
import { Router } from "../../app/router";
import { applyTheme, useThemeStore } from "../../stores/themeStore";
import { useEffect } from "react";

export function AppShell() {
  const mode = useThemeStore((state) => state.mode);

  useEffect(() => {
    applyTheme(mode);
  }, [mode]);

  return (
    <div className="app-shell h-screen flex overflow-hidden">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <Header />
        <main className="app-main flex-1 overflow-auto">
          <Router />
        </main>
      </div>
    </div>
  );
}
