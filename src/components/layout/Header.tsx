import { useNavigation } from "../../stores/navigationStore";
import { ChevronLeft, DatabaseZap, Sparkles } from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";

export function Header() {
  const { page, goBack, canGoBack } = useNavigation();

  const titleMap: Record<string, string> = {
    "project-list": "项目列表",
    "project-overview": "项目概览",
    dataset: "数据集管理",
    "competition-list": "比赛列表",
    "competition-create": "创建比赛",
    "competition-play": "对战",
    "competition-results": "比赛结果",
    "competition-report": "分析报告",
    settings: "设置",
  };

  return (
    <header className="chrome-header shrink-0">
      <div className="flex min-w-0 items-center gap-3">
        {canGoBack() && (
          <button
            onClick={goBack}
            className="chrome-icon-button"
            title="返回"
            aria-label="返回"
          >
            <ChevronLeft size={20} />
          </button>
        )}
        <div className="min-w-0">
          <h1 className="text-md-on-surface text-base font-semibold">
            {titleMap[page.route] || ""}
          </h1>
          <p className="hidden text-xs text-md-on-surface-variant sm:block">本地优先的 pairwise decision workspace</p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <div className="hidden items-center gap-2 rounded-full border border-md-outline-variant bg-md-surface-container-low px-3 py-2 text-xs text-md-on-surface-variant shadow-sm lg:flex">
          <DatabaseZap size={14} className="text-google-green" />
          <span>Local decision workspace</span>
        </div>
        <button className="chrome-ai-button" title="智能工作台" aria-label="智能工作台">
          <Sparkles size={16} />
          <span className="hidden sm:inline">Studio</span>
        </button>
        <ThemeToggle />
      </div>
    </header>
  );
}
