import type { CSSProperties, ReactNode } from "react";
import { useEffect, useMemo, useState } from "react";
import { useNavigation } from "../stores/navigationStore";
import { getCompetition } from "../db/repositories/competitionRepository";
import { getReportByCompetition } from "../db/repositories/reportRepository";
import type { Competition } from "../types/competition";
import type { CompetitionReport, RatingSnapshot, ReportInsight } from "../types/report";
import { downloadRankingCsv } from "../logic/export/exportRankingCsv";
import { downloadReportMarkdown } from "../logic/export/exportReportMarkdown";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertTriangle,
  FileDown,
  Gauge,
  Sparkles,
  Tag,
  Target,
  Trophy,
  TrendingUp,
  Zap,
} from "lucide-react";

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

const tooltipLabelStyle: CSSProperties = {
  color: "var(--md-on-surface)",
  fontWeight: 700,
};

const insightIcons: Record<ReportInsight["type"], ReactNode> = {
  stable_winner: <Trophy size={16} className="text-google-yellow" />,
  controversial_item: <Zap size={16} className="text-google-red" />,
  dark_horse: <TrendingUp size={16} className="text-google-blue" />,
  low_confidence: <AlertTriangle size={16} className="text-google-red" />,
  elimination_candidate: <Target size={16} className="text-md-outline" />,
  tag_pattern: <Tag size={16} className="text-google-green" />,
};

function ChartCard({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  return (
    <section className="surface-card p-5 md:p-6">
      <div className="mb-4 flex items-start justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold text-md-on-surface">{title}</h2>
          {subtitle && <p className="mt-1 text-xs text-md-on-surface-variant">{subtitle}</p>}
        </div>
        <span className="h-2 w-2 rounded-full bg-google-blue shadow-[0_0_18px_rgba(66,133,244,0.65)]" />
      </div>
      {children}
    </section>
  );
}

function MetricTile({
  label,
  value,
  accent,
}: {
  label: string;
  value: ReactNode;
  accent: string;
}) {
  return (
    <div className="metric-tile" style={{ borderTop: `3px solid ${accent}` }}>
      <p className="text-xs font-semibold text-md-on-surface-variant">{label}</p>
      <p className="mt-2 text-xl font-semibold text-md-on-surface">{value}</p>
    </div>
  );
}

export function CompetitionReportPage() {
  const { page } = useNavigation();
  const competitionId = page.route === "competition-report" ? page.competitionId : "";
  const [competition, setCompetition] = useState<Competition | null>(null);
  const [report, setReport] = useState<CompetitionReport | null>(null);

  useEffect(() => {
    if (!competitionId) return;

    (async () => {
      setCompetition((await getCompetition(competitionId)) || null);
      setReport((await getReportByCompetition(competitionId)) || null);
    })();
  }, [competitionId]);

  const participantName = useMemo(() => {
    const names = new Map<string, string>();
    competition?.participantSnapshot.forEach((participant) => {
      names.set(participant.itemId, participant.name);
    });
    return (itemId: string, maxLength = 12) => {
      const name = names.get(itemId) || itemId;
      return name.length > maxLength ? `${name.slice(0, maxLength)}…` : name;
    };
  }, [competition]);

  const handleExportMarkdown = () => {
    if (report && competition) downloadReportMarkdown(competition, report);
  };

  const handleExportCsv = () => {
    if (report && competition) downloadRankingCsv(competition, report.rankings);
  };

  if (!competition) {
    return (
      <div className="mx-auto max-w-5xl animate-fade-in">
        <div className="surface-card p-6 text-sm text-md-on-surface-variant">加载中...</div>
      </div>
    );
  }

  if (!report) {
    return (
      <div className="mx-auto max-w-5xl animate-fade-in">
        <div className="surface-card p-6 text-sm text-md-on-surface-variant">报告尚未生成。</div>
      </div>
    );
  }

  const winLossData = report.chartData.winLoss.slice(0, 12).map((winLoss) => ({
    name: participantName(winLoss.itemId, 8),
    wins: winLoss.wins,
    losses: winLoss.losses,
    draws: winLoss.draws,
  }));

  const confidenceDist = [
    { name: "低可信", value: report.rankings.filter((ranking) => ranking.confidence < 40).length },
    {
      name: "中等可信",
      value: report.rankings.filter((ranking) => ranking.confidence >= 40 && ranking.confidence < 70).length,
    },
    {
      name: "较可信",
      value: report.rankings.filter((ranking) => ranking.confidence >= 70 && ranking.confidence < 90).length,
    },
    { name: "高可信", value: report.rankings.filter((ranking) => ranking.confidence >= 90).length },
  ].filter((item) => item.value > 0);

  const topK = competition.settings.targetTopK || Math.min(10, report.rankings.length);
  const topKData = report.rankings.slice(0, topK).map((ranking) => ({
    name: participantName(ranking.itemId, 10),
    rating: ranking.rating,
    confidence: ranking.confidence,
  }));

  const radarData = report.rankings.slice(0, Math.min(8, report.rankings.length)).map((ranking) => ({
    name: participantName(ranking.itemId, 8),
    winRate: ranking.matches > 0 ? Math.round((ranking.wins / ranking.matches) * 100) : 0,
    confidence: ranking.confidence,
  }));

  return (
    <div className="mx-auto max-w-6xl space-y-6 animate-fade-in">
      <section className="hero-panel p-6 md:p-7">
        <div className="relative z-10 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0">
            <div className="google-rail mb-5 max-w-64" />
            <span className="accent-chip">
              <Sparkles size={14} className="text-google-blue" />
              Analysis report
            </span>
            <h1 className="mt-4 text-3xl font-semibold text-md-on-surface">分析报告</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-md-on-surface-variant">{competition.name}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button onClick={handleExportCsv} className="secondary-action">
              <FileDown size={18} /> CSV
            </button>
            <button onClick={handleExportMarkdown} className="primary-action">
              <FileDown size={18} /> Markdown
            </button>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <MetricTile label="参赛数量" value={report.summary.participantCount} accent={GOOGLE_COLORS[0]} />
        <MetricTile label="比较次数" value={report.summary.comparisonCount} accent={GOOGLE_COLORS[3]} />
        <MetricTile
          label="持续时间"
          value={report.summary.durationMinutes != null ? `${report.summary.durationMinutes} 分钟` : "N/A"}
          accent={GOOGLE_COLORS[2]}
        />
        <MetricTile label="评价维度" value={competition.dimension} accent={GOOGLE_COLORS[1]} />
        <MetricTile
          label="平均决策"
          value={report.summary.averageDecisionSeconds != null ? `${report.summary.averageDecisionSeconds}s` : "N/A"}
          accent={GOOGLE_COLORS[0]}
        />
      </section>

      {report.chartData.scoreDistribution.length > 0 && (
        <ChartCard title="评分分布" subtitle="观察 Elo 分段中的样本密度">
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={report.chartData.scoreDistribution}>
              <CartesianGrid strokeDasharray="3 3" stroke={CHART_GRID} />
              <XAxis dataKey="bucket" stroke={CHART_TEXT} fontSize={11} />
              <YAxis stroke={CHART_TEXT} fontSize={11} />
              <Tooltip contentStyle={tooltipStyle} labelStyle={tooltipLabelStyle} />
              <Bar dataKey="count" fill={GOOGLE_COLORS[0]} radius={[6, 6, 0, 0]} name="数量" />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {winLossData.length > 0 && (
          <ChartCard title="胜负统计" subtitle="Top 12 项目的胜、负、平结构">
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={winLossData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke={CHART_GRID} />
                <XAxis type="number" stroke={CHART_TEXT} fontSize={11} />
                <YAxis dataKey="name" type="category" stroke={CHART_TEXT} fontSize={10} width={82} />
                <Tooltip contentStyle={tooltipStyle} labelStyle={tooltipLabelStyle} />
                <Legend wrapperStyle={{ fontSize: "11px", color: CHART_TEXT }} />
                <Bar dataKey="wins" fill={GOOGLE_COLORS[3]} stackId="a" name="胜" />
                <Bar dataKey="draws" fill={GOOGLE_COLORS[2]} stackId="a" name="平" />
                <Bar dataKey="losses" fill={GOOGLE_COLORS[1]} stackId="a" name="负" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        )}

        {confidenceDist.length > 0 && (
          <ChartCard title="可信度分布" subtitle="按可信度区间拆分最终排名">
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie
                  data={confidenceDist}
                  cx="50%"
                  cy="50%"
                  innerRadius={56}
                  outerRadius={96}
                  dataKey="value"
                  labelLine={false}
                >
                  {confidenceDist.map((_, index) => (
                    <Cell key={index} fill={GOOGLE_COLORS[index % GOOGLE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} labelStyle={tooltipLabelStyle} />
                <Legend wrapperStyle={{ fontSize: "11px", color: CHART_TEXT }} />
              </PieChart>
            </ResponsiveContainer>
          </ChartCard>
        )}
      </div>

      {topKData.length > 0 && (
        <ChartCard title={`Top ${topK} 评分对比`} subtitle="最高排名项目的评分和可信度">
          <ResponsiveContainer width="100%" height={320}>
            <BarChart data={topKData}>
              <CartesianGrid strokeDasharray="3 3" stroke={CHART_GRID} />
              <XAxis dataKey="name" stroke={CHART_TEXT} fontSize={10} angle={-20} textAnchor="end" height={64} />
              <YAxis stroke={CHART_TEXT} fontSize={11} />
              <Tooltip contentStyle={tooltipStyle} labelStyle={tooltipLabelStyle} />
              <Legend wrapperStyle={{ fontSize: "11px", color: CHART_TEXT }} />
              <Bar dataKey="rating" fill={GOOGLE_COLORS[0]} radius={[6, 6, 0, 0]} name="评分" />
              <Bar dataKey="confidence" fill={GOOGLE_COLORS[3]} radius={[6, 6, 0, 0]} name="可信度" />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      )}

      {radarData.length > 0 && (
        <ChartCard title="决胜率与可信度" subtitle="Top 8 项目的稳定性轮廓">
          <ResponsiveContainer width="100%" height={320}>
            <RadarChart data={radarData}>
              <PolarGrid stroke={CHART_GRID} />
              <PolarAngleAxis dataKey="name" stroke={CHART_TEXT} fontSize={10} />
              <PolarRadiusAxis stroke={CHART_TEXT} fontSize={10} domain={[0, 100]} />
              <Radar name="胜率 %" dataKey="winRate" stroke={GOOGLE_COLORS[3]} fill={GOOGLE_COLORS[3]} fillOpacity={0.22} />
              <Radar name="可信度" dataKey="confidence" stroke={GOOGLE_COLORS[0]} fill={GOOGLE_COLORS[0]} fillOpacity={0.2} />
              <Tooltip contentStyle={tooltipStyle} labelStyle={tooltipLabelStyle} />
              <Legend wrapperStyle={{ fontSize: "11px", color: CHART_TEXT }} />
            </RadarChart>
          </ResponsiveContainer>
        </ChartCard>
      )}

      <section className="surface-card overflow-hidden">
        <div className="border-b border-md-outline-variant p-5 md:p-6">
          <div className="flex items-center gap-2">
            <Gauge size={18} className="text-google-blue" />
            <h2 className="text-sm font-semibold text-md-on-surface">最终排名</h2>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="table-surface min-w-[720px] text-sm">
            <thead>
              <tr className="text-left">
                <th className="px-4 py-3">#</th>
                <th className="px-4 py-3">名称</th>
                <th className="px-4 py-3 text-right">评分</th>
                <th className="px-4 py-3 text-right">可信度</th>
                <th className="px-4 py-3 text-center">胜-负-平</th>
              </tr>
            </thead>
            <tbody>
              {report.rankings.map((ranking: RatingSnapshot) => {
                const fullName = competition.participantSnapshot.find((participant) => participant.itemId === ranking.itemId)?.name || ranking.itemId;
                return (
                  <tr key={ranking.itemId} className="transition hover:bg-md-surface-container-high">
                    <td className="px-4 py-3 font-mono text-xs text-md-outline">{ranking.rank}</td>
                    <td className="max-w-72 truncate px-4 py-3 font-medium text-md-on-surface">{fullName}</td>
                    <td className="px-4 py-3 text-right font-mono text-md-on-surface">{ranking.rating}</td>
                    <td className="px-4 py-3 text-right font-mono text-md-outline">{ranking.confidence}</td>
                    <td className="px-4 py-3 text-center font-mono text-md-outline">
                      {ranking.wins}-{ranking.losses}-{ranking.draws}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {report.insights.length > 0 && (
        <section className="surface-card p-5 md:p-6">
          <div className="mb-4 flex items-center gap-2">
            <Sparkles size={18} className="text-google-yellow" />
            <h2 className="text-sm font-semibold text-md-on-surface">深度洞察</h2>
          </div>
          <div className="grid gap-3">
            {report.insights.map((insight, index) => (
              <article key={`${insight.type}-${index}`} className="border-l-4 border-google-blue bg-md-surface-container p-4">
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-md-surface-container-high">
                    {insightIcons[insight.type]}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-md-on-surface">{insight.title}</p>
                    <p className="mt-1 text-xs leading-6 text-md-on-surface-variant">{insight.description}</p>
                    {insight.itemIds && insight.itemIds.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {insight.itemIds.slice(0, 5).map((id) => (
                          <span key={id} className="accent-chip">
                            {participantName(id, 14)}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
