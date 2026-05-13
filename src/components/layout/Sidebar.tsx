import { useNavigation, type Page } from "../../stores/navigationStore";
import { BarChart3, GitCompareArrows, Layers, Settings, Sparkles } from "lucide-react";

export function Sidebar() {
  const { page, navigate } = useNavigation();

  const navItems = [
    { label: "项目", route: "project-list" as const, icon: Layers },
  ];

  return (
    <aside className="chrome-sidebar">
      <div className="px-4 py-5">
        <button
          onClick={() => navigate({ route: "project-list" })}
          className="flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left transition hover:bg-md-surface-container-high"
        >
          <div className="brand-mark">
            <span className="brand-dot bg-google-blue" />
            <span className="brand-dot bg-google-red" />
            <span className="brand-dot bg-google-yellow" />
            <span className="brand-dot bg-google-green" />
          </div>
          <div className="min-w-0">
            <span className="block truncate text-sm font-semibold text-md-on-surface">Pairwise Studio</span>
            <span className="block text-[11px] text-md-on-surface-variant">Rank with clarity</span>
          </div>
        </button>
      </div>

      <div className="mx-4 mb-4 rounded-lg border border-md-outline-variant bg-md-surface-container-low p-3 shadow-sm">
        <div className="mb-3 flex items-center gap-2 text-xs font-medium text-md-on-surface">
          <Sparkles size={14} className="text-md-primary" />
          Decision engine
        </div>
        <div className="grid grid-cols-2 gap-2 text-center">
          <div className="rounded-lg bg-md-surface-container px-2 py-2">
            <GitCompareArrows size={14} className="mx-auto mb-1 text-google-blue" />
            <span className="text-[10px] text-md-on-surface-variant">Pairwise</span>
          </div>
          <div className="rounded-lg bg-md-surface-container px-2 py-2">
            <BarChart3 size={14} className="mx-auto mb-1 text-google-green" />
            <span className="text-[10px] text-md-on-surface-variant">Reports</span>
          </div>
        </div>
      </div>

      <nav className="flex-1 px-3 py-2 space-y-1">
        {navItems.map(({ label, route, icon: Icon }) => {
          const active = page.route === route;
          return (
            <button
              key={route}
              onClick={() => navigate({ route } as Page)}
              className={`nav-pill ${
                active
                  ? "nav-pill-active"
                  : "text-md-on-surface-variant hover:bg-md-surface-container-high"
              }`}
            >
              <Icon size={20} />
              <span className="font-medium">{label}</span>
            </button>
          );
        })}
      </nav>

      <div className="px-3 py-4">
        <button
          onClick={() => navigate({ route: "settings" })}
          className={`nav-pill ${
            page.route === "settings"
              ? "nav-pill-active"
              : "text-md-on-surface-variant hover:bg-md-surface-container-high"
          }`}
        >
          <Settings size={20} />
          <span className="font-medium">设置</span>
        </button>
      </div>
    </aside>
  );
}
