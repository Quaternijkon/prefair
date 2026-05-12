import { useEffect, useState } from "react";
import { useNavigation } from "../stores/navigationStore";
import { getCompetition } from "../db/repositories/competitionRepository";
import { getReportByCompetition } from "../db/repositories/reportRepository";
import type { Competition } from "../types/competition";
import type { CompetitionReport, RatingSnapshot, ReportInsight } from "../types/report";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Legend } from "recharts";
import { Trophy, AlertTriangle, Zap, Target, FileDown, TrendingUp, Tag } from "lucide-react";

const COLORS = ["#D0BCFF", "#EFB8C8", "#81C784", "#FFB74D", "#90CAF9", "#CE93D8"];
const insightIcons: Record<string, React.ReactNode> = {
  stable_winner: <Trophy size={16} className="text-amber-400" />,
  controversial_item: <Zap size={16} className="text-orange-400" />,
  dark_horse: <TrendingUp size={16} className="text-purple-400" />,
  low_confidence: <AlertTriangle size={16} className="text-red-400" />,
  elimination_candidate: <Target size={16} className="text-gray-400" />,
  tag_pattern: <Tag size={16} className="text-green-400" />,
};

export function CompetitionReportPage() {
  const { page } = useNavigation();
  const competitionId = page.route === "competition-report" ? page.competitionId : "";
  const [competition, setCompetition] = useState<Competition | null>(null);
  const [report, setReport] = useState<CompetitionReport | null>(null);

  useEffect(() => {
    if (!competitionId) return;
    (async () => { setCompetition(await getCompetition(competitionId) || null); setReport(await getReportByCompetition(competitionId) || null); })();
  }, [competitionId]);

  const handleExportMarkdown = () => {
    if (!report || !competition) return;
    let md = `# ${competition.name}\n\n- **评价维度**: ${competition.dimension}\n- **模式**: ${competition.mode}\n- **参赛**: ${report.summary.participantCount}\n- **比较**: ${report.summary.comparisonCount}\n\n## 排名\n| # | 名称 | 评分 | 可信度 | 胜-负-平 |\n|---|------|------|--------|----------|\n`;
    for (const r of report.rankings) { const name = competition.participantSnapshot.find((p) => p.itemId === r.itemId)?.name || r.itemId; md += `| ${r.rank} | ${name} | ${r.rating} | ${r.confidence} | ${r.wins}-${r.losses}-${r.draws} |\n`; }
    md += `\n## 洞察\n`; for (const ins of report.insights) md += `### ${ins.title}\n${ins.description}\n\n`;
    const blob = new Blob([md], { type: "text/markdown" }); const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = `报告-${competition.name}.md`; a.click(); URL.revokeObjectURL(url);
  };

  const handleExportCsv = () => {
    if (!report || !competition) return;
    const rows = ["排名,名称,评分,可信度,胜,负,平,场次"];
    for (const r of report.rankings) { const name = competition.participantSnapshot.find((p) => p.itemId === r.itemId)?.name || r.itemId; rows.push(`${r.rank},${name},${r.rating},${r.confidence},${r.wins},${r.losses},${r.draws},${r.matches}`); }
    const blob = new Blob([rows.join("\n")], { type: "text/csv" }); const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = `排名-${competition.name}.csv`; a.click(); URL.revokeObjectURL(url);
  };

  if (!competition) return <p className="text-md-on-surface-variant">加载中...</p>;
  if (!report) return <p className="text-md-on-surface-variant">报告尚未生成。</p>;

  const winLossData = report.chartData.winLoss.slice(0, 12).map((wl) => { const name = competition.participantSnapshot.find((p) => p.itemId === wl.itemId)?.name?.slice(0, 8) || wl.itemId.slice(0, 8); return { name, wins: wl.wins, losses: wl.losses, draws: wl.draws }; });
  const confidenceDist = [
    { name: "低可信", value: report.rankings.filter((r: { confidence: number }) => r.confidence < 40).length },
    { name: "中等可信", value: report.rankings.filter((r: { confidence: number }) => r.confidence >= 40 && r.confidence < 70).length },
    { name: "较可信", value: report.rankings.filter((r: { confidence: number }) => r.confidence >= 70 && r.confidence < 90).length },
    { name: "高可信", value: report.rankings.filter((r: { confidence: number }) => r.confidence >= 90).length },
  ].filter((d) => d.value > 0);
  const topK = competition.settings.targetTopK || Math.min(10, report.rankings.length);
  const topKData = report.rankings.slice(0, topK).map((r) => { const name = competition.participantSnapshot.find((p) => p.itemId === r.itemId)?.name?.slice(0, 10) || r.itemId.slice(0, 10); return { name, rating: r.rating, confidence: r.confidence }; });
  const radarData = report.rankings.slice(0, Math.min(8, report.rankings.length)).map((r) => { const name = competition.participantSnapshot.find((p) => p.itemId === r.itemId)?.name?.slice(0, 8) || r.itemId.slice(0, 8); return { name, winRate: r.matches > 0 ? Math.round((r.wins / r.matches) * 100) : 0, confidence: r.confidence }; });

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-medium text-md-on-surface" style={{ fontFamily: "'Google Sans', sans-serif" }}>分析报告</h1>
          <p className="text-sm text-md-on-surface-variant mt-1">{competition.name}</p>
        </div>
        <div className="flex gap-2">
          <button onClick={handleExportCsv} className="flex items-center gap-2 px-4 py-2.5 rounded-2xl text-sm font-medium text-md-on-tertiary-container bg-md-tertiary-container hover:brightness-110 transition-all"><FileDown size={18} />CSV</button>
          <button onClick={handleExportMarkdown} className="flex items-center gap-2 px-4 py-2.5 rounded-2xl text-sm font-medium text-md-on-primary bg-md-primary hover:brightness-110 transition-all"><FileDown size={18} />Markdown</button>
        </div>
      </div>

      <div className="bg-md-surface-container-low rounded-3xl p-6">
        <h2 className="text-sm font-medium text-md-on-surface mb-4">比赛概览</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-md-surface-container rounded-2xl p-4"><p className="text-xs text-md-on-surface-variant mb-1">参赛数量</p><p className="text-xl font-medium text-md-on-surface">{report.summary.participantCount}</p></div>
          <div className="bg-md-surface-container rounded-2xl p-4"><p className="text-xs text-md-on-surface-variant mb-1">比较次数</p><p className="text-xl font-medium text-md-on-surface">{report.summary.comparisonCount}</p></div>
          <div className="bg-md-surface-container rounded-2xl p-4"><p className="text-xs text-md-on-surface-variant mb-1">持续时间</p><p className="text-xl font-medium text-md-on-surface">{report.summary.durationMinutes != null ? `${report.summary.durationMinutes}分钟` : "N/A"}</p></div>
          <div className="bg-md-surface-container rounded-2xl p-4"><p className="text-xs text-md-on-surface-variant mb-1">评价维度</p><p className="text-sm font-medium text-md-on-surface">{competition.dimension}</p></div>
        </div>
      </div>

      {report.chartData.scoreDistribution.length > 0 && (
        <div className="bg-md-surface-container-low rounded-3xl p-6">
          <h2 className="text-sm font-medium text-md-on-surface mb-4">评分分布</h2>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={report.chartData.scoreDistribution}><CartesianGrid strokeDasharray="3 3" stroke="#49454F" /><XAxis dataKey="bucket" stroke="#938F99" fontSize={11} /><YAxis stroke="#938F99" fontSize={11} /><Tooltip contentStyle={{ background: "#2B2930", border: "1px solid #49454F", borderRadius: "12px" }} labelStyle={{ color: "#CAC4D0" }} /><Bar dataKey="count" fill="#D0BCFF" radius={[4, 4, 0, 0]} name="数量" /></BarChart>
          </ResponsiveContainer>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {winLossData.length > 0 && (
          <div className="bg-md-surface-container-low rounded-3xl p-6">
            <h2 className="text-sm font-medium text-md-on-surface mb-4">胜负统计 (Top 12)</h2>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={winLossData} layout="vertical"><CartesianGrid strokeDasharray="3 3" stroke="#49454F" /><XAxis type="number" stroke="#938F99" fontSize={11} /><YAxis dataKey="name" type="category" stroke="#938F99" fontSize={10} width={80} /><Tooltip contentStyle={{ background: "#2B2930", border: "1px solid #49454F", borderRadius: "12px" }} labelStyle={{ color: "#CAC4D0" }} /><Bar dataKey="wins" fill="#81C784" stackId="a" name="胜" /><Bar dataKey="draws" fill="#FFB74D" stackId="a" name="平" /><Bar dataKey="losses" fill="#EFB8C8" stackId="a" name="负" radius={[4, 4, 0, 0]} /></BarChart>
            </ResponsiveContainer>
          </div>
        )}
        {confidenceDist.length > 0 && (
          <div className="bg-md-surface-container-low rounded-3xl p-6">
            <h2 className="text-sm font-medium text-md-on-surface mb-4">可信度分布</h2>
            <ResponsiveContainer width="100%" height={260}>
              <PieChart><Pie data={confidenceDist} cx="50%" cy="50%" innerRadius={40} outerRadius={90} dataKey="value" label={({ name, value }) => `${name}: ${value}`} labelLine={false}>{confidenceDist.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}</Pie><Tooltip contentStyle={{ background: "#2B2930", border: "1px solid #49454F", borderRadius: "12px" }} /><Legend wrapperStyle={{ fontSize: "11px" }} /></PieChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {topKData.length > 0 && (
        <div className="bg-md-surface-container-low rounded-3xl p-6">
          <h2 className="text-sm font-medium text-md-on-surface mb-4">Top {topK} 评分对比</h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={topKData}><CartesianGrid strokeDasharray="3 3" stroke="#49454F" /><XAxis dataKey="name" stroke="#938F99" fontSize={10} angle={-20} textAnchor="end" height={60} /><YAxis stroke="#938F99" fontSize={11} /><Tooltip contentStyle={{ background: "#2B2930", border: "1px solid #49454F", borderRadius: "12px" }} /><Bar dataKey="rating" fill="#D0BCFF" radius={[4, 4, 0, 0]} name="评分" /></BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {radarData.length > 0 && (
        <div className="bg-md-surface-container-low rounded-3xl p-6">
          <h2 className="text-sm font-medium text-md-on-surface mb-4">决胜率与可信度 (Top 8)</h2>
          <ResponsiveContainer width="100%" height={300}>
            <RadarChart data={radarData}><PolarGrid stroke="#49454F" /><PolarAngleAxis dataKey="name" stroke="#938F99" fontSize={10} /><PolarRadiusAxis stroke="#938F99" fontSize={10} /><Radar name="胜率 %" dataKey="winRate" stroke="#81C784" fill="#81C784" fillOpacity={0.2} /><Radar name="可信度" dataKey="confidence" stroke="#D0BCFF" fill="#D0BCFF" fillOpacity={0.2} /><Tooltip contentStyle={{ background: "#2B2930", border: "1px solid #49454F", borderRadius: "12px" }} /><Legend wrapperStyle={{ fontSize: "11px" }} /></RadarChart>
          </ResponsiveContainer>
        </div>
      )}

      <div className="bg-md-surface-container-low rounded-3xl p-6">
        <h2 className="text-sm font-medium text-md-on-surface mb-4">最终排名</h2>
        <div className="overflow-hidden">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-md-outline-variant text-left text-xs text-md-on-surface-variant font-medium"><th className="px-3 py-2 w-10">#</th><th className="px-3 py-2">名称</th><th className="px-3 py-2 text-right">评分</th><th className="px-3 py-2 text-right">可信度</th><th className="px-3 py-2 text-center">胜-负-平</th></tr></thead>
            <tbody>{report.rankings.map((r: RatingSnapshot) => { const name = competition.participantSnapshot.find((p) => p.itemId === r.itemId)?.name || r.itemId; return (<tr key={r.itemId} className="border-b border-md-outline-variant/50"><td className="px-3 py-2 text-md-outline">{r.rank}</td><td className="px-3 py-2 text-md-on-surface truncate max-w-48">{name}</td><td className="px-3 py-2 text-right font-mono text-md-on-surface">{r.rating}</td><td className="px-3 py-2 text-right font-mono text-md-outline">{r.confidence}</td><td className="px-3 py-2 text-center font-mono text-md-outline">{r.wins}-{r.losses}-{r.draws}</td></tr>); })}</tbody>
          </table>
        </div>
      </div>

      {report.insights.length > 0 && (
        <div className="bg-md-surface-container-low rounded-3xl p-6">
          <h2 className="text-sm font-medium text-md-on-surface mb-4">深度洞察</h2>
          <div className="space-y-2">
            {report.insights.map((ins: ReportInsight, i: number) => (
              <div key={i} className="flex items-start gap-3 p-4 bg-md-surface-container rounded-2xl">
                {insightIcons[ins.type] || <Zap size={16} className="text-md-outline" />}
                <div>
                  <p className="text-sm font-medium text-md-on-surface">{ins.title}</p>
                  <p className="text-xs text-md-on-surface-variant mt-1 leading-relaxed">{ins.description}</p>
                  {ins.itemIds && ins.itemIds.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {ins.itemIds.slice(0, 5).map((id: string) => { const name = competition.participantSnapshot.find((p) => p.itemId === id)?.name || id; return (<span key={id} className="px-2 py-0.5 bg-md-secondary-container text-md-on-secondary-container rounded-full text-xs font-medium">{name}</span>); })}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
