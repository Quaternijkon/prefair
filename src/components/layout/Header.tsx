import { useNavigation } from "../../stores/navigationStore";
import { ChevronLeft, DatabaseZap, Sparkles } from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";

const titleMap: Record<string, string> = {
  "project-list": "决策工作台",
  "decision-setup": "创建决策",
  "project-overview": "决策概览",
  dataset: "候选项看板",
  "option-board": "候选项看板",
  "criteria-lab": "标准和权重",
  "decision-funnel": "决策漏斗",
  "decision-journal": "决策日志",
  "template-library": "模板库",
  "backup-center": "本地数据中心",
  "competition-list": "比较任务",
  "competition-create": "创建比较",
  "competition-play": "比较会话",
  "competition-results": "比较结果",
  "competition-report": "决策报告",
  settings: "设置",
};

export function Header() {
  const { page, goBack, canGoBack } = useNavigation();

  return (
    <header className="chrome-header shrink-0">
      <div className="flex min-w-0 items-center gap-3">
        {canGoBack() && (
          <button onClick={goBack} className="chrome-icon-button" title="返回" aria-label="返回">
            <ChevronLeft size={20} />
          </button>
        )}
        <div className="min-w-0">
          <h1 className="text-base font-semibold text-md-on-surface">{titleMap[page.route] || ""}</h1>
          <p className="hidden text-xs text-md-on-surface-variant sm:block">离线优先的个人决策工作台</p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <div className="hidden items-center gap-2 rounded-full border border-md-outline-variant bg-md-surface-container-low px-3 py-2 text-xs text-md-on-surface-variant shadow-sm lg:flex">
          <DatabaseZap size={14} className="text-google-green" />
          <span>IndexedDB local-first</span>
        </div>
        <button className="chrome-ai-button" title="决策工作台" aria-label="决策工作台">
          <Sparkles size={16} />
          <span className="hidden sm:inline">Studio</span>
        </button>
        <ThemeToggle />
      </div>
    </header>
  );
}
