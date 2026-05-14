import { useNavigation, type Page } from "../../stores/navigationStore";
import {
  Archive,
  BookTemplate,
  Database,
  Layers,
  Settings,
  Sparkles,
  type LucideIcon,
} from "lucide-react";

const navItems: Array<{ label: string; page: Page; icon: LucideIcon }> = [
  { label: "决策", page: { route: "project-list" }, icon: Layers },
  { label: "模板", page: { route: "template-library" }, icon: BookTemplate },
  { label: "日志", page: { route: "decision-journal" }, icon: Archive },
  { label: "备份", page: { route: "backup-center" }, icon: Database },
];

export function Sidebar() {
  const { page, navigate } = useNavigation();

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
            <span className="block text-[11px] text-md-on-surface-variant">Local decision workspace</span>
          </div>
        </button>
      </div>

      <div className="mx-4 mb-4 rounded-lg border border-md-outline-variant bg-md-surface-container-low p-3 shadow-sm">
        <div className="mb-3 flex items-center gap-2 text-xs font-medium text-md-on-surface">
          <Sparkles size={14} className="text-md-primary" />
          Choice OS
        </div>
        <div className="grid grid-cols-4 gap-1.5">
          <span className="h-2 rounded-full bg-google-blue" />
          <span className="h-2 rounded-full bg-google-red" />
          <span className="h-2 rounded-full bg-google-yellow" />
          <span className="h-2 rounded-full bg-google-green" />
        </div>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-2">
        {navItems.map(({ label, page: targetPage, icon: Icon }) => {
          const active = page.route === targetPage.route;
          return (
            <button
              key={targetPage.route}
              onClick={() => navigate(targetPage)}
              className={`nav-pill ${
                active ? "nav-pill-active" : "text-md-on-surface-variant hover:bg-md-surface-container-high"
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
