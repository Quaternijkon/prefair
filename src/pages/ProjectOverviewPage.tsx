import { useEffect, useState } from "react";
import {
  Archive,
  BarChart3,
  Database,
  FileDown,
  GitCompareArrows,
  ListChecks,
  Play,
  SlidersHorizontal,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import { useNavigation } from "../stores/navigationStore";
import { getProject } from "../db/repositories/projectRepository";
import { getItemsByProject } from "../db/repositories/itemRepository";
import { getCompetitionsByProject } from "../db/repositories/competitionRepository";
import {
  getDecisionBrief,
  getDecisionCriteria,
  getOptionReviewStates,
} from "../db/repositories/decisionRepository";
import { getDecisionJournalEntries } from "../db/repositories/journalRepository";
import { exportProjectById } from "../logic/backup/collectProjectExportData";
import type { Competition } from "../types/competition";
import type { DecisionBrief } from "../types/decision";
import type { Project } from "../types/project";
import { formatDate } from "../utils/date";

export function ProjectOverviewPage() {
  const { page, navigate } = useNavigation();
  const projectId = page.route === "project-overview" ? page.projectId : "";
  const [project, setProject] = useState<Project | null>(null);
  const [brief, setBrief] = useState<DecisionBrief | undefined>();
  const [itemCount, setItemCount] = useState(0);
  const [shortlistCount, setShortlistCount] = useState(0);
  const [criteriaCount, setCriteriaCount] = useState(0);
  const [journalCount, setJournalCount] = useState(0);
  const [competitions, setCompetitions] = useState<Competition[]>([]);

  useEffect(() => {
    if (!projectId) return;
    (async () => {
      const [loadedProject, loadedBrief, items, states, criteria, comps, entries] = await Promise.all([
        getProject(projectId),
        getDecisionBrief(projectId),
        getItemsByProject(projectId),
        getOptionReviewStates(projectId),
        getDecisionCriteria(projectId),
        getCompetitionsByProject(projectId),
        getDecisionJournalEntries(projectId),
      ]);
      setProject(loadedProject || null);
      setBrief(loadedBrief);
      setItemCount(items.length);
      setShortlistCount(states.filter((state) => state.stage === "keep" || state.stage === "maybe" || state.stage === "finalist").length);
      setCriteriaCount(criteria.length);
      setCompetitions(comps);
      setJournalCount(entries.length);
    })();
  }, [projectId]);

  if (!project) return <p className="text-md-on-surface-variant">加载中...</p>;

  const runningCount = competitions.filter((competition) => competition.status === "running" || competition.status === "paused").length;
  const completedCount = competitions.filter((competition) => competition.status === "completed").length;

  const handleExport = async () => {
    try {
      await exportProjectById(project.id);
    } catch (error) {
      alert(`导出失败: ${error}`);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 animate-fade-in">
      <section className="hero-panel p-6 md:p-8">
        <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex items-start gap-5">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg bg-md-primary-container shadow-sm">
              <span className="text-3xl font-bold text-md-on-primary-container">{project.name[0]}</span>
            </div>
            <div>
              <span className="accent-chip">
                <Sparkles size={14} className="text-google-blue" />
                Active decision
              </span>
              <h1 className="mt-4 text-3xl font-semibold text-md-on-surface md:text-4xl">{brief?.title || project.name}</h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-md-on-surface-variant">
                {brief?.background || project.description || "尚未填写背景。"}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <span className="accent-chip">{brief?.decisionType || project.itemType}</span>
                <span className="accent-chip">{brief?.desiredOutcome || "ranked_list"}</span>
                <span className="accent-chip">Schema v{project.schemaVersion}</span>
                <span className="accent-chip">创建于 {formatDate(project.createdAt)}</span>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button onClick={handleExport} className="secondary-action">
              <FileDown size={18} />
              导出
            </button>
            <button onClick={() => navigate({ route: "decision-funnel", projectId: project.id })} className="primary-action">
              <ListChecks size={18} />
              进入漏斗
            </button>
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard icon={Database} label="候选项" value={itemCount} helper={`${shortlistCount} 个在短名单中`} onClick={() => navigate({ route: "option-board", projectId: project.id })} />
        <MetricCard icon={SlidersHorizontal} label="标准" value={criteriaCount} helper="权重与否决项" onClick={() => navigate({ route: "criteria-lab", projectId: project.id })} />
        <MetricCard icon={GitCompareArrows} label="比较任务" value={competitions.length} helper={`${runningCount} 进行中 · ${completedCount} 完成`} onClick={() => navigate({ route: "competition-list", projectId: project.id })} />
        <MetricCard icon={Archive} label="日志" value={journalCount} helper="决定与复盘" onClick={() => navigate({ route: "decision-journal", projectId: project.id })} />
      </section>

      <section className="grid gap-5 lg:grid-cols-[1fr_360px]">
        <div className="surface-card p-5">
          <h2 className="text-lg font-semibold text-md-on-surface">推荐工作流</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <WorkflowButton title="收集和初筛候选项" helper="Inbox -> Keep / Maybe / Drop" onClick={() => navigate({ route: "option-board", projectId: project.id })} />
            <WorkflowButton title="配置标准和权重" helper="高风险选择建议启用" onClick={() => navigate({ route: "criteria-lab", projectId: project.id })} />
            <WorkflowButton title="创建短会话比较" helper="默认使用 Keep 和 Maybe" onClick={() => navigate({ route: "competition-create", projectId: project.id })} />
            <WorkflowButton title="保存最终决定" helper="写下理由和复盘日期" onClick={() => navigate({ route: "decision-journal", projectId: project.id })} />
          </div>
        </div>
        <div className="surface-card p-5">
          <div className="mb-4 flex items-center gap-2">
            <BarChart3 size={18} className="text-google-green" />
            <h2 className="text-lg font-semibold text-md-on-surface">当前状态</h2>
          </div>
          <div className="space-y-3 text-sm text-md-on-surface-variant">
            <p>候选项越多，越应该先用看板初筛，而不是直接循环比较所有组合。</p>
            <p>当短名单形成后，运行 8-12 次比较即可先看结果，不需要等待“绝对可信”。</p>
            <p>最后请保存一条决策日志，让之后的自己知道当时为什么这么选。</p>
          </div>
          <button onClick={() => navigate({ route: "competition-create", projectId: project.id })} className="primary-action mt-5 w-full">
            <Play size={18} />
            开始比较
          </button>
        </div>
      </section>
    </div>
  );
}

function MetricCard({
  icon: Icon,
  label,
  value,
  helper,
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  value: number;
  helper: string;
  onClick: () => void;
}) {
  return (
    <button onClick={onClick} className="surface-card surface-card-hover p-5 text-left">
      <div className="google-rail mb-4" />
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-lg bg-md-surface-container-high">
        <Icon size={20} className="text-google-blue" />
      </div>
      <p className="text-sm font-semibold text-md-on-surface">{label}</p>
      <p className="mt-2 text-3xl font-semibold text-md-on-surface">{value}</p>
      <p className="mt-1 text-xs text-md-on-surface-variant">{helper}</p>
    </button>
  );
}

function WorkflowButton({ title, helper, onClick }: { title: string; helper: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="rounded-lg border border-md-outline-variant bg-md-surface-container-low p-4 text-left transition hover:border-md-primary hover:bg-md-surface-container-high">
      <p className="text-sm font-semibold text-md-on-surface">{title}</p>
      <p className="mt-1 text-xs text-md-on-surface-variant">{helper}</p>
    </button>
  );
}
