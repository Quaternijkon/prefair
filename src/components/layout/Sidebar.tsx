import { useNavigation, type Page } from "../../stores/navigationStore";
import { Settings, Layers } from "lucide-react";

export function Sidebar() {
  const { page, navigate } = useNavigation();

  const navItems = [
    { label: "项目", route: "project-list" as const, icon: Layers },
  ];

  return (
    <aside className="w-56 flex flex-col shrink-0 bg-md-surface-container-lowest border-r border-md-outline-variant">
      <div className="px-4 py-4 border-b border-md-outline-variant">
        <button
          onClick={() => navigate({ route: "project-list" })}
          className="flex items-center gap-3 hover:opacity-80 transition-opacity"
        >
          <div className="w-8 h-8 rounded-xl bg-md-primary-container flex items-center justify-center">
            <Layers size={18} className="text-md-on-primary-container" />
          </div>
          <span className="text-md-on-surface text-lg font-medium tracking-tight" style={{ fontFamily: "'Google Sans', sans-serif" }}>
            Pairwise Studio
          </span>
        </button>
      </div>

      <nav className="flex-1 px-2 py-3 space-y-1">
        {navItems.map(({ label, route, icon: Icon }) => {
          const active = page.route === route;
          return (
            <button
              key={route}
              onClick={() => navigate({ route } as Page)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-2xl text-sm transition-all duration-200 ${
                active
                  ? "bg-md-secondary-container text-md-on-secondary-container"
                  : "text-md-on-surface-variant hover:bg-md-surface-container-highest"
              }`}
            >
              <Icon size={20} />
              <span className="font-medium">{label}</span>
            </button>
          );
        })}
      </nav>

      <div className="px-2 py-3 border-t border-md-outline-variant">
        <button
          onClick={() => navigate({ route: "settings" })}
          className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-2xl text-sm transition-all duration-200 ${
            page.route === "settings"
              ? "bg-md-secondary-container text-md-on-secondary-container"
              : "text-md-on-surface-variant hover:bg-md-surface-container-highest"
          }`}
        >
          <Settings size={20} />
          <span className="font-medium">设置</span>
        </button>
      </div>
    </aside>
  );
}
