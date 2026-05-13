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
import { Database, Trophy, Play, FileDown, Settings, Sparkles, TimerReset, BarChart3 } from "lucide-react";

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
    <div className="mx-auto max-w-6xl space-y-6 animate-fade-in">
      <div className="hero-panel p-6 md:p-8">
        <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex items-start gap-5">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg bg-md-primary-container shadow-sm">
              <span className="text-3xl font-bold text-md-on-primary-container">{project.name[0]}</span>
            </div>
            <div>
              <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-md-outline-variant bg-md-surface-container-low px-3 py-1.5 text-xs font-semibold text-md-on-surface-variant">
                <Sparkles size={14} className="text-google-blue" />
                Active project
              </div>
              <h1 className="text-3xl font-semibold text-md-on-surface md:text-4xl">{project.name}</h1>
              {project.description && (
                <p className="mt-2 max-w-xl text-sm leading-6 text-md-on-surface-variant">{project.description}</p>
              )}
              <div className="mt-4 flex flex-wrap gap-2 text-xs">
                <span className="accent-chip">{project.itemType === "image" ? "图片项目" : "文本项目"}</span>
                <span className="accent-chip">创建于 {formatDate(project.createdAt)}</span>
                <span className="accent-chip">Schema v{project.schemaVersion}</span>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            <button onClick={handleExport} className="secondary-action">
              <FileDown size={18} />
              导出项目
            </button>
            <button onClick={() => navigate({ route: "competition-create", projectId: project.id })} className="primary-action">
              <Play size={18} />
              新建比赛
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <button
          onClick={() => navigate({ route: "dataset", projectId: project.id })}
          className="surface-card surface-card-hover p-5 text-left"
        >
          <div className="google-rail mb-4" />
          <div className="w-12 h-12 rounded-lg bg-md-tertiary-container flex items-center justify-center mb-3">
            <Database size={22} className="text-md-on-tertiary-container" />
          </div>
          <p className="font-semibold text-md-on-surface">数据集</p>
          <p className="text-sm text-md-on-surface-variant mt-1">
            {itemCount} 个{project.itemType === "image" ? "图片" : "文本"}项
          </p>
        </button>
        <button
          onClick={() => navigate({ route: "competition-list", projectId: project.id })}
          className="surface-card surface-card-hover p-5 text-left"
        >
          <div className="google-rail mb-4" />
          <div className="w-12 h-12 rounded-lg bg-md-secondary-container flex items-center justify-center mb-3">
            <Trophy size={22} className="text-md-on-secondary-container" />
          </div>
          <p className="font-semibold text-md-on-surface">比赛</p>
          <p className="text-sm text-md-on-surface-variant mt-1">
            {draftCount} 草稿 · {runningCount} 进行中 · {completedCount} 已完成
          </p>
        </button>
        <button
          onClick={() => navigate({ route: "competition-create", projectId: project.id })}
          className="surface-card surface-card-hover p-5 text-left"
        >
          <div className="google-rail mb-4" />
          <div className="w-12 h-12 rounded-lg bg-md-primary-container flex items-center justify-center mb-3">
            <Play size={22} className="text-md-on-primary-container" />
          </div>
          <p className="font-semibold text-md-on-surface">新建比赛</p>
          <p className="text-sm text-md-on-surface-variant mt-1">开始成对比较排序</p>
        </button>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="surface-card p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-md-on-surface">下一步</h2>
              <p className="text-sm text-md-on-surface-variant">把候选项组织成可判断的比赛。</p>
            </div>
            <TimerReset size={22} className="text-google-blue" />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <button onClick={() => navigate({ route: "dataset", projectId: project.id })} className="secondary-action justify-start">管理数据集</button>
            <button onClick={() => navigate({ route: "competition-list", projectId: project.id })} className="secondary-action justify-start">查看比赛</button>
          </div>
        </div>
        <div className="surface-card p-5">
          <div className="mb-4 flex items-center gap-3">
            <BarChart3 size={20} className="text-google-green" />
            <h2 className="text-lg font-semibold text-md-on-surface">项目控制</h2>
          </div>
          <div className="flex flex-wrap gap-2">
            <button onClick={handleExport} className="secondary-action">
              <FileDown size={18} />
              导出项目
            </button>
            <button onClick={() => navigate({ route: "settings" })} className="secondary-action">
              <Settings size={18} />
              设置
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
