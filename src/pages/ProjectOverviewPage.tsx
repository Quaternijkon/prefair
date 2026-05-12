import { useEffect, useState } from "react";
import { useNavigation } from "../stores/navigationStore";
import { getProject, setProjectExportedAt } from "../db/repositories/projectRepository";
import { getItemsByProject } from "../db/repositories/itemRepository";
import { getCompetitionsByProject } from "../db/repositories/competitionRepository";
import { getAssetsByProject } from "../db/repositories/assetRepository";
import { getComparisonsByCompetition } from "../db/repositories/comparisonRepository";
import { getReportByCompetition } from "../db/repositories/reportRepository";
import { exportProject } from "../logic/export/exportProject";
import type { Project } from "../types/project";
import type { Competition } from "../types/competition";
import { formatDate } from "../utils/date";
import { Database, Trophy, Play, FileDown, Settings } from "lucide-react";

export function ProjectOverviewPage() {
  const { page, navigate } = useNavigation();
  const projectId = page.route === "project-overview" ? page.projectId : "";
  const [project, setProject] = useState<Project | null>(null);
  const [itemCount, setItemCount] = useState(0);
  const [competitions, setCompetitions] = useState<Competition[]>([]);

  useEffect(() => {
    if (!projectId) return;
    (async () => {
      const p = await getProject(projectId);
      if (!p) return;
      setProject(p);
      const items = await getItemsByProject(projectId);
      setItemCount(items.length);
      const comps = await getCompetitionsByProject(projectId);
      setCompetitions(comps);
    })();
  }, [projectId]);

  if (!project) return <p className="text-md-on-surface-variant">加载中...</p>;

  const handleExport = async () => {
    try {
      const items = await getItemsByProject(project.id);
      const assets = await getAssetsByProject(project.id);
      const competitionsList = await getCompetitionsByProject(project.id);
      const allComparisons = [];
      const allReports = [];
      for (const comp of competitionsList) {
        const comps = await getComparisonsByCompetition(comp.id);
        allComparisons.push(...comps);
        const rep = await getReportByCompetition(comp.id);
        if (rep) allReports.push(rep);
      }
      await exportProject({
        project,
        items,
        assets,
        competitions: competitionsList,
        comparisons: allComparisons,
        reports: allReports,
      });
      await setProjectExportedAt(project.id);
    } catch (err) {
      alert(`导出失败: ${err}`);
    }
  };

  const draftCount = competitions.filter((c) => c.status === "draft").length;
  const runningCount = competitions.filter((c) => c.status === "running" || c.status === "paused").length;
  const completedCount = competitions.filter((c) => c.status === "completed").length;

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
      <div className="bg-md-surface-container-low rounded-3xl p-6">
        <div className="flex items-center gap-4 mb-3">
          <div className="w-14 h-14 rounded-2xl bg-md-primary-container flex items-center justify-center shrink-0">
            <span className="text-2xl font-bold text-md-on-primary-container">{project.name[0]}</span>
          </div>
          <div>
            <h1 className="text-xl font-medium text-md-on-surface" style={{ fontFamily: "'Google Sans', sans-serif" }}>{project.name}</h1>
            {project.description && (
              <p className="text-sm text-md-on-surface-variant mt-0.5">{project.description}</p>
            )}
          </div>
        </div>
        <div className="flex gap-3 ml-[72px] text-xs">
          <span className="px-2 py-0.5 bg-md-secondary-container text-md-on-secondary-container rounded-full font-medium">
            {project.itemType === "image" ? "图片" : "文本"}
          </span>
          <span className="text-md-outline">创建于 {formatDate(project.createdAt)}</span>
          <span className="text-md-outline">v{project.schemaVersion}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <button
          onClick={() => navigate({ route: "dataset", projectId: project.id })}
          className="bg-md-surface-container-low hover:bg-md-surface-container-high rounded-3xl p-5 text-left transition-all duration-200 border border-transparent hover:border-md-outline-variant"
        >
          <div className="w-12 h-12 rounded-2xl bg-md-tertiary-container flex items-center justify-center mb-3">
            <Database size={22} className="text-md-on-tertiary-container" />
          </div>
          <p className="font-medium text-md-on-surface">数据集</p>
          <p className="text-sm text-md-on-surface-variant mt-1">
            {itemCount} 个{project.itemType === "image" ? "图片" : "文本"}项
          </p>
        </button>
        <button
          onClick={() => navigate({ route: "competition-list", projectId: project.id })}
          className="bg-md-surface-container-low hover:bg-md-surface-container-high rounded-3xl p-5 text-left transition-all duration-200 border border-transparent hover:border-md-outline-variant"
        >
          <div className="w-12 h-12 rounded-2xl bg-md-secondary-container flex items-center justify-center mb-3">
            <Trophy size={22} className="text-md-on-secondary-container" />
          </div>
          <p className="font-medium text-md-on-surface">比赛</p>
          <p className="text-sm text-md-on-surface-variant mt-1">
            {draftCount} 草稿 · {runningCount} 进行中 · {completedCount} 已完成
          </p>
        </button>
        <button
          onClick={() => navigate({ route: "competition-create", projectId: project.id })}
          className="bg-md-surface-container-low hover:bg-md-surface-container-high rounded-3xl p-5 text-left transition-all duration-200 border border-transparent hover:border-md-outline-variant"
        >
          <div className="w-12 h-12 rounded-2xl bg-md-primary-container flex items-center justify-center mb-3">
            <Play size={22} className="text-md-on-primary-container" />
          </div>
          <p className="font-medium text-md-on-surface">新建比赛</p>
          <p className="text-sm text-md-on-surface-variant mt-1">开始成对比较排序</p>
        </button>
      </div>

      <div className="flex gap-2">
        <button
          onClick={handleExport}
          className="flex items-center gap-2 px-4 py-2.5 rounded-2xl text-sm font-medium text-md-on-tertiary-container bg-md-tertiary-container hover:brightness-110 transition-all duration-200"
        >
          <FileDown size={18} />
          导出项目
        </button>
        <button
          onClick={() => navigate({ route: "settings" })}
          className="flex items-center gap-2 px-4 py-2.5 rounded-2xl text-sm font-medium text-md-on-surface-variant hover:bg-md-surface-container-highest transition-all duration-200"
        >
          <Settings size={18} />
          设置
        </button>
      </div>
    </div>
  );
}
