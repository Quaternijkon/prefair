import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowRight, GitCompareArrows, ListChecks } from "lucide-react";
import { useNavigation } from "../stores/navigationStore";
import { getProject } from "../db/repositories/projectRepository";
import { getItemsByProject } from "../db/repositories/itemRepository";
import { getCompetitionsByProject } from "../db/repositories/competitionRepository";
import { getReportByCompetition } from "../db/repositories/reportRepository";
import {
  getDecisionBrief,
  getDecisionCriteria,
  getOptionReviewStates,
} from "../db/repositories/decisionRepository";
import { getDecisionNextAction, type DecisionStageCounts } from "../logic/decision/nextAction";
import type { DecisionBrief, OptionStage } from "../types/decision";
import type { Project } from "../types/project";

const stages: Array<{ key: OptionStage | "brief" | "comparison" | "decision"; label: string; helper: string }> = [
  { key: "brief", label: "Brief", helper: "定义问题和边界" },
  { key: "inbox", label: "Inbox", helper: "收集候选项" },
  { key: "keep", label: "Triage", helper: "保留 / 观望 / 淘汰" },
  { key: "comparison", label: "Shortlist", helper: "短会话比较" },
  { key: "finalist", label: "Finals", helper: "决赛复核" },
  { key: "decision", label: "Decision", helper: "保存决定与理由" },
];

export function DecisionFunnelPage() {
  const { page, navigate } = useNavigation();
  const projectId = page.route === "decision-funnel" ? page.projectId : "";
  const [project, setProject] = useState<Project | null>(null);
  const [brief, setBrief] = useState<DecisionBrief | undefined>();
  const [counts, setCounts] = useState<DecisionStageCounts>({
    inbox: 0,
    keep: 0,
    maybe: 0,
    drop: 0,
    finalist: 0,
    winner: 0,
    archived: 0,
  });
  const [itemCount, setItemCount] = useState(0);
  const [criteriaCount, setCriteriaCount] = useState(0);
  const [comparisonCount, setComparisonCount] = useState(0);
  const [topKStability, setTopKStability] = useState(0);

  const load = useCallback(async () => {
    if (!projectId) return;
    const [loadedProject, loadedBrief, items, reviewStates, criteria, competitions] = await Promise.all([
      getProject(projectId),
      getDecisionBrief(projectId),
      getItemsByProject(projectId),
      getOptionReviewStates(projectId),
      getDecisionCriteria(projectId),
      getCompetitionsByProject(projectId),
    ]);
    const nextCounts: DecisionStageCounts = {
      inbox: 0,
      keep: 0,
      maybe: 0,
      drop: 0,
      finalist: 0,
      winner: 0,
      archived: 0,
    };
    const reviewMap = new Map(reviewStates.map((state) => [state.itemId, state.stage]));
    for (const item of items) {
      const stage = reviewMap.get(item.id) || "inbox";
      nextCounts[stage] += 1;
    }
    let comparisons = 0;
    let stability = 0;
    for (const competition of competitions) {
      const report = await getReportByCompetition(competition.id);
      if (report) {
        comparisons += report.summary.comparisonCount;
        stability = Math.max(stability, report.summary.topKStability || 0);
      }
    }
    setProject(loadedProject || null);
    setBrief(loadedBrief);
    setCounts(nextCounts);
    setItemCount(items.length);
    setCriteriaCount(criteria.length);
    setComparisonCount(comparisons);
    setTopKStability(stability);
  }, [projectId]);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  const action = useMemo(
    () =>
      getDecisionNextAction({
        totalOptions: itemCount,
        stageCounts: counts,
        comparisonCount,
        topKStability,
        hasBrief: Boolean(brief),
        hasCriteria: criteriaCount > 0,
      }),
    [brief, comparisonCount, counts, criteriaCount, itemCount, topKStability]
  );

  if (!project) return <p className="text-md-on-surface-variant">加载中...</p>;

  const handleNavigate = () => {
    if (action.route === "decision-setup") navigate({ route: "decision-setup" });
    else if (action.route === "option-board") navigate({ route: "option-board", projectId });
    else if (action.route === "criteria-lab") navigate({ route: "criteria-lab", projectId });
    else if (action.route === "competition-create") navigate({ route: "competition-create", projectId });
    else if (action.route === "decision-journal") navigate({ route: "decision-journal", projectId });
    else navigate({ route: "competition-list", projectId });
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 animate-fade-in">
      <section className="hero-panel p-6 md:p-8">
        <div className="relative z-10 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="google-rail mb-5 max-w-56" />
            <span className="accent-chip">
              <ListChecks size={14} className="text-google-blue" />
              Decision Funnel
            </span>
            <h1 className="mt-4 text-3xl font-semibold text-md-on-surface">决策漏斗</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-md-on-surface-variant">
              目标是用更少但更有信息量的动作，从混乱候选项走到可解释决定。
            </p>
          </div>
          <div className="surface-card p-4">
            <p className="text-xs font-semibold text-md-on-surface-variant">下一步建议</p>
            <p className="mt-2 text-lg font-semibold text-md-on-surface">{action.title}</p>
            <p className="mt-1 text-xs leading-5 text-md-on-surface-variant">{action.description}</p>
            <button onClick={handleNavigate} className="primary-action mt-4 w-full">
              执行下一步
              <ArrowRight size={16} />
            </button>
          </div>
        </div>
      </section>

      <section className="grid gap-3 md:grid-cols-3 xl:grid-cols-6">
        {stages.map((stage, index) => {
          const value =
            stage.key === "brief"
              ? brief ? 1 : 0
              : stage.key === "comparison"
                ? comparisonCount
                : stage.key === "decision"
                  ? counts.winner
                  : counts[stage.key];
          return (
            <article key={stage.key} className="surface-card p-4">
              <div className="mb-3 flex items-center justify-between">
                <span className="accent-chip">{index + 1}</span>
                <GitCompareArrows size={16} className="text-md-outline" />
              </div>
              <p className="text-sm font-semibold text-md-on-surface">{stage.label}</p>
              <p className="mt-1 text-xs text-md-on-surface-variant">{stage.helper}</p>
              <p className="mt-4 text-2xl font-semibold text-md-on-surface">{value}</p>
            </article>
          );
        })}
      </section>

      <section className="grid gap-5 lg:grid-cols-[1fr_360px]">
        <div className="surface-card p-5">
          <h2 className="text-lg font-semibold text-md-on-surface">{brief?.title || project.name}</h2>
          <p className="mt-2 text-sm leading-6 text-md-on-surface-variant">{brief?.background || project.description || "尚未填写背景。"}</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-4">
            <Metric label="候选项" value={itemCount} />
            <Metric label="标准" value={criteriaCount} />
            <Metric label="比较" value={comparisonCount} />
            <Metric label="稳定度" value={`${topKStability}%`} />
          </div>
        </div>
        <div className="surface-card p-5">
          <h2 className="text-sm font-semibold text-md-on-surface">减少疲劳的规则</h2>
          <ul className="mt-3 space-y-2 text-xs leading-5 text-md-on-surface-variant">
            <li>先淘汰明显不合适的项，再比较短名单。</li>
            <li>一轮 Session 目标保持在 8-12 次判断。</li>
            <li>当结果足够可用时，保存理由比继续比较更重要。</li>
            <li>低稳定度不是失败，只提示最小追加动作。</li>
          </ul>
        </div>
      </section>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="metric-tile">
      <p className="text-xs text-md-on-surface-variant">{label}</p>
      <p className="mt-2 text-xl font-semibold text-md-on-surface">{value}</p>
    </div>
  );
}
