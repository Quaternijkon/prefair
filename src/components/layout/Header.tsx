import { useNavigation } from "../../stores/navigationStore";
import { ChevronLeft } from "lucide-react";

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
    <header className="h-14 bg-md-surface-container-lowest border-b border-md-outline-variant flex items-center px-4 shrink-0">
      {canGoBack() && (
        <button
          onClick={goBack}
          className="w-8 h-8 flex items-center justify-center rounded-full text-md-on-surface-variant hover:bg-md-surface-container-highest transition-colors mr-2"
        >
          <ChevronLeft size={20} />
        </button>
      )}
      <h1 className="text-md-on-surface text-lg font-medium" style={{ fontFamily: "'Google Sans', sans-serif" }}>
        {titleMap[page.route] || ""}
      </h1>
    </header>
  );
}
