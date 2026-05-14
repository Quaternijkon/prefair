import type { CSSProperties, ReactNode } from "react";
import { useEffect, useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Archive, FileDown, Gauge, Sparkles, Target, Trophy } from "lucide-react";
import { useNavigation } from "../stores/navigationStore";
import { getCompetition } from "../db/repositories/competitionRepository";
import { getReportByCompetition } from "../db/repositories/reportRepository";
import {
  getComparisonNotesByCompetition,
  getDecisionBrief,
  getDecisionCriteria,
} from "../db/repositories/decisionRepository";
import { downloadRankingCsv } from "../logic/export/exportRankingCsv";
import { downloadReportMarkdown } from "../logic/export/exportReportMarkdown";
import type { Competition } from "../types/competition";
import type { CompetitionReport, RatingSnapshot } from "../types/report";
import type { ComparisonNote, DecisionBrief, DecisionCriterion } from "../types/decision";

const GOOGLE_COLORS = ["#4285f4", "#ea4335", "#fbbc05", "#34a853"];
const CHART_TEXT = "var(--md-on-surface-variant)";
const CHART_GRID = "var(--md-outline-variant)";

const tooltipStyle: CSSProperties = {
  background: "var(--md-surface-container)",
  border: "1px solid var(--md-outline-variant)",
  borderRadius: "8px",
  color: "var(--md-on-surface)",
  boxShadow: "var(--shadow-card)",
};

export function CompetitionReportPage() {
  const { page, navigate } = useNavigation();
  const projectId = page.route === "competition-report" ? page.projectId : "";
  const competitionId = page.route === "competition-report" ? page.competitionId : "";
  const [competition, setCompetition] = useState<Competition | null>(null);
  const [report, setReport] = useState<CompetitionReport | null>(null);
  const [brief, setBrief] = useState<DecisionBrief | undefined>();
  const [criteria, setCriteria] = useState<DecisionCriterion[]>([]);
  const [notes, setNotes] = useState<ComparisonNote[]>([]);

  useEffect(() => {
    if (!competitionId) return;
    (async () => {
      const loadedCompetition = await getCompetition(competitionId);
      setCompetition(loadedCompetition || null);
      setReport((await getReportByCompetition(competitionId)) || null);
      if (loadedCompetition) {
        const [loadedBrief, loadedCriteria, loadedNotes] = await Promise.all([
          getDecisionBrief(loadedCompetition.projectId),
          getDecisionCriteria(loadedCompetition.projectId),
          getComparisonNotesByCompetition(competitionId),
        ]);
        setBrief(loadedBrief);
        setCriteria(loadedCriteria);
        setNotes(loadedNotes);
      }
    })();
  }, [competitionId]);

  const participantName = useMemo(() => {
    const names = new Map<string, string>();
    competition?.participantSnapshot.forEach((participant) => names.set(participant.itemId, participant.name));
    return (itemId: string, maxLength = 14) => {
      const name = names.get(itemId) || itemId;
      return name.length > maxLength ? `${name.slice(0, maxLength)}...` : name;
    };
  }, [competition]);

  if (!competition) {
    return <div className="surface-card p-6 text-sm text-md-on-surface-variant">加载中...</div>;
  }

  if (!report) {
    return <div className="surface-card p-6 text-sm text-md-on-surface-variant">报告尚未生成。</div>;
  }

  const winner = report.rankings[0];
  const runnerUp = report.rankings[1];
  const closeGap = winner && runnerUp ? winner.rating - runnerUp.rating : undefined;
  const confidenceCopy =
    winner.confidence >= 70
      ? "当前记录已经给出清晰倾向。"
      : "当前信号可用但仍有不确定性，建议只追加最少比较。";
  const uncertaintyNotes = notes.filter((note) => note.uncertaintyReason);

  const winLossData = report.chartData.winLoss.slice(0, 10).map((item) => ({
    name: participantName(item.itemId, 8),
    wins: item.wins,
    losses: item.losses,
    draws: item.draws,
  }));
  const confidenceData = [
    { name: "低", value: report.rankings.filter((ranking) => ranking.confidence < 40).length },
    { name: "中", value: report.rankings.filter((ranking) => ranking.confidence >= 40 && ranking.confidence < 70).length },
    { name: "较高", value: report.rankings.filter((ranking) => ranking.confidence >= 70 && ranking.confidence < 90).length },
    { name: "高", value: report.rankings.filter((ranking) => ranking.confidence >= 90).length },
  ].filter((item) => item.value > 0);
  const topData = report.rankings.slice(0, competition.settings.targetTopK || 8).map((ranking) => ({
    name: participantName(ranking.itemId, 9),
    rating: ranking.rating,
    confidence: ranking.confidence,
  }));

  return (
    <div className="mx-auto max-w-7xl space-y-6 animate-fade-in">
      <section className="hero-panel p-6 md:p-8">
        <div className="relative z-10 grid gap-6 lg:grid-cols-[1fr_360px] lg:items-end">
          <div>
            <div className="google-rail mb-5 max-w-64" />
            <span className="accent-chip">
              <Sparkles size={14} className="text-google-blue" />
              Decision Report 2.0
            </span>
            <h1 className="mt-4 text-3xl font-semibold text-md-on-surface md:text-4xl">
              建议选择：{participantName(winner.itemId, 28)}
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-md-on-surface-variant">
              基于 {report.summary.comparisonCount} 次有效比较，{participantName(winner.itemId)} 当前排名第一，评分 {winner.rating}，可信度 {winner.confidence}。{confidenceCopy}
            </p>
          </div>
          <div className="surface-card p-4">
            <p className="text-xs font-semibold text-md-on-surface-variant">为什么是它</p>
            <div className="mt-3 space-y-2 text-sm text-md-on-surface-variant">
              <p>胜负记录：{winner.wins}-{winner.losses}-{winner.draws}</p>
              {runnerUp && <p>领先第二名：{closeGap} 分</p>}
              <p>比较维度：{competition.dimension}</p>
              <p>样本来源：基于你的本地判断记录</p>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <button onClick={() => downloadRankingCsv(competition, report.rankings)} className="secondary-action min-h-9 px-3 text-xs">
                <FileDown size={14} />
                CSV
              </button>
              <button onClick={() => downloadReportMarkdown(competition, report)} className="secondary-action min-h-9 px-3 text-xs">
                <FileDown size={14} />
                Markdown
              </button>
              <button onClick={() => navigate({ route: "decision-journal", projectId })} className="primary-action min-h-9 px-3 text-xs">
                <Archive size={14} />
                保存决定
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <Metric label="候选项" value={report.summary.participantCount} />
        <Metric label="有效比较" value={report.summary.comparisonCount} />
        <Metric label="Top 稳定度" value={`${report.summary.topKStability || 0}%`} />
        <Metric label="平均判断" value={report.summary.averageDecisionSeconds != null ? `${report.summary.averageDecisionSeconds}s` : "N/A"} />
        <Metric label="不确定记录" value={uncertaintyNotes.length} />
      </section>

      {brief && (
        <section className="surface-card p-5">
          <h2 className="text-lg font-semibold text-md-on-surface">决策摘要</h2>
          <p className="mt-2 text-sm leading-6 text-md-on-surface-variant">{brief.background || "未填写背景。"}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <span className="accent-chip">{brief.decisionType}</span>
            <span className="accent-chip">{brief.desiredOutcome}</span>
            <span className="accent-chip">{brief.stakes}</span>
            {brief.deadlineAt && <span className="accent-chip">截止 {brief.deadlineAt}</span>}
          </div>
        </section>
      )}

      <section className="grid gap-4 lg:grid-cols-2">
        {topData.length > 0 && (
          <ChartCard title="Top 候选项评分">
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={topData}>
                <CartesianGrid strokeDasharray="3 3" stroke={CHART_GRID} />
                <XAxis dataKey="name" stroke={CHART_TEXT} fontSize={10} />
                <YAxis stroke={CHART_TEXT} fontSize={11} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: "11px", color: CHART_TEXT }} />
                <Bar dataKey="rating" name="评分" fill={GOOGLE_COLORS[0]} radius={[6, 6, 0, 0]} />
                <Bar dataKey="confidence" name="可信度" fill={GOOGLE_COLORS[3]} radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        )}

        {confidenceData.length > 0 && (
          <ChartCard title="可信度分布">
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie data={confidenceData} dataKey="value" cx="50%" cy="50%" innerRadius={58} outerRadius={96} labelLine={false}>
                  {confidenceData.map((_, index) => <Cell key={index} fill={GOOGLE_COLORS[index % GOOGLE_COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: "11px", color: CHART_TEXT }} />
              </PieChart>
            </ResponsiveContainer>
          </ChartCard>
        )}
      </section>

      {winLossData.length > 0 && (
        <ChartCard title="胜负结构">
          <ResponsiveContainer width="100%" height={320}>
            <BarChart data={winLossData} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke={CHART_GRID} />
              <XAxis type="number" stroke={CHART_TEXT} fontSize={11} />
              <YAxis dataKey="name" type="category" stroke={CHART_TEXT} fontSize={10} width={90} />
              <Tooltip contentStyle={tooltipStyle} />
              <Legend wrapperStyle={{ fontSize: "11px", color: CHART_TEXT }} />
              <Bar dataKey="wins" fill={GOOGLE_COLORS[3]} stackId="a" name="胜" />
              <Bar dataKey="draws" fill={GOOGLE_COLORS[2]} stackId="a" name="平" />
              <Bar dataKey="losses" fill={GOOGLE_COLORS[1]} stackId="a" name="负" radius={[0, 6, 6, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      )}

      {criteria.length > 0 && (
        <section className="surface-card p-5">
          <div className="mb-4 flex items-center gap-2">
            <Target size={18} className="text-google-blue" />
            <h2 className="text-lg font-semibold text-md-on-surface">标准贡献</h2>
          </div>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {criteria.map((criterion) => (
              <div key={criterion.id} className="rounded-lg border border-md-outline-variant bg-md-surface-container p-4">
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-sm font-semibold text-md-on-surface">{criterion.name}</p>
                  <span className="accent-chip">权重 {criterion.weight}</span>
                </div>
                <p className="text-xs leading-5 text-md-on-surface-variant">{criterion.description}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="surface-card overflow-hidden">
        <div className="border-b border-md-outline-variant p-5">
          <div className="flex items-center gap-2">
            <Gauge size={18} className="text-google-blue" />
            <h2 className="text-lg font-semibold text-md-on-surface">完整排名</h2>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="table-surface min-w-[760px] text-sm">
            <thead>
              <tr className="text-left">
                <th className="px-4 py-3">#</th>
                <th className="px-4 py-3">名称</th>
                <th className="px-4 py-3 text-right">评分</th>
                <th className="px-4 py-3 text-right">可信度</th>
                <th className="px-4 py-3 text-center">胜-负-平</th>
                <th className="px-4 py-3 text-right">场次</th>
              </tr>
            </thead>
            <tbody>
              {report.rankings.map((ranking: RatingSnapshot) => (
                <tr key={ranking.itemId} className="transition hover:bg-md-surface-container-high">
                  <td className="px-4 py-3 font-mono text-xs text-md-outline">{ranking.rank}</td>
                  <td className="max-w-72 truncate px-4 py-3 font-medium text-md-on-surface">{participantName(ranking.itemId, 40)}</td>
                  <td className="px-4 py-3 text-right font-mono text-md-on-surface">{ranking.rating}</td>
                  <td className="px-4 py-3 text-right font-mono text-md-outline">{ranking.confidence}</td>
                  <td className="px-4 py-3 text-center font-mono text-md-outline">{ranking.wins}-{ranking.losses}-{ranking.draws}</td>
                  <td className="px-4 py-3 text-right font-mono text-md-outline">{ranking.matches}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {report.insights.length > 0 && (
        <section className="surface-card p-5">
          <div className="mb-4 flex items-center gap-2">
            <Trophy size={18} className="text-google-yellow" />
            <h2 className="text-lg font-semibold text-md-on-surface">可解释洞察</h2>
          </div>
          <div className="grid gap-3">
            {report.insights.map((insight, index) => (
              <article key={`${insight.type}-${index}`} className="border-l-4 border-google-blue bg-md-surface-container p-4">
                <p className="text-sm font-semibold text-md-on-surface">{insight.title}</p>
                <p className="mt-1 text-xs leading-6 text-md-on-surface-variant">{insight.description}</p>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function ChartCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="surface-card p-5">
      <h2 className="mb-4 text-lg font-semibold text-md-on-surface">{title}</h2>
      {children}
    </section>
  );
}

function Metric({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="metric-tile">
      <p className="text-xs font-semibold text-md-on-surface-variant">{label}</p>
      <p className="mt-2 text-xl font-semibold text-md-on-surface">{value}</p>
    </div>
  );
}
