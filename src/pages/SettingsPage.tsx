import type { LucideIcon } from "lucide-react";
import { AlertTriangle, Database, Info, MonitorCog, Moon, ShieldAlert, Sun, Trash2 } from "lucide-react";
import { db } from "../db/db";
import { useThemeStore, type ThemeMode } from "../stores/themeStore";

const themeOptions: Array<{ mode: ThemeMode; label: string; icon: LucideIcon }> = [
  { mode: "light", label: "浅色", icon: Sun },
  { mode: "dark", label: "深色", icon: Moon },
  { mode: "system", label: "跟随系统", icon: MonitorCog },
];

export function SettingsPage() {
  const { mode, setMode } = useThemeStore();

  const handleClearAll = async () => {
    if (!window.confirm("此操作将永久删除所有数据，无法撤销。确定要继续吗？")) return;
    await db.delete();
    window.location.reload();
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 animate-fade-in">
      <section className="hero-panel p-6 md:p-7">
        <div className="relative z-10">
          <div className="google-rail mb-5 max-w-56" />
          <span className="accent-chip">
            <ShieldAlert size={14} className="text-google-blue" />
            Studio settings
          </span>
          <h1 className="mt-4 text-3xl font-semibold text-md-on-surface">设置</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-md-on-surface-variant">
            外观偏好、本地数据和版本信息集中在这里。
          </p>
        </div>
      </section>

      <section className="surface-card p-5 md:p-6">
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-md-primary-container text-md-on-primary-container">
            <MonitorCog size={18} />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-md-on-surface">外观</h2>
            <p className="text-xs text-md-on-surface-variant">主题模式</p>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {themeOptions.map(({ mode: optionMode, label, icon: Icon }) => (
            <button
              key={optionMode}
              type="button"
              onClick={() => setMode(optionMode)}
              className={mode === optionMode ? "primary-action" : "secondary-action"}
            >
              <Icon size={16} />
              {label}
            </button>
          ))}
        </div>
      </section>

      <section className="surface-card p-5 md:p-6">
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-md-tertiary-container text-md-on-tertiary-container">
            <Database size={18} />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-md-on-surface">数据管理</h2>
            <p className="text-xs text-md-on-surface-variant">IndexedDB 本地数据</p>
          </div>
        </div>

        <div className="border-l-4 border-google-yellow bg-md-surface-container p-4">
          <div className="flex items-start gap-3">
            <AlertTriangle size={20} className="mt-0.5 shrink-0 text-md-warning" />
            <div>
              <p className="text-sm font-semibold text-md-on-surface">仅本地存储</p>
              <p className="mt-1 text-xs leading-6 text-md-on-surface-variant">
                所有数据存储在浏览器的本地 IndexedDB 中。清除浏览器数据、使用隐私/无痕模式或更换浏览器都将导致数据丢失。
              </p>
            </div>
          </div>
        </div>

        <div className="mt-5 border-t border-md-outline-variant pt-5">
          <button onClick={handleClearAll} className="danger-action">
            <Trash2 size={16} /> 删除所有数据
          </button>
          <p className="mt-2 text-xs text-md-outline">此操作不可撤销，执行前请确保已导出项目备份。</p>
        </div>
      </section>

      <section className="surface-card p-5 md:p-6">
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-md-secondary-container text-md-on-secondary-container">
            <Info size={18} />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-md-on-surface">关于</h2>
            <p className="text-xs text-md-on-surface-variant">Pairwise Studio v0.1.0</p>
          </div>
        </div>
        <p className="text-sm leading-6 text-md-on-surface-variant">
          纯前端成对比较排序与分析工具，支持图片和文本项目、Elo 积分排名、多维度分析报告以及导入导出。
        </p>
      </section>
    </div>
  );
}
