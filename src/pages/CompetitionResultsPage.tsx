import { useEffect, useState } from "react";
import { useNavigation } from "../stores/navigationStore";
import { getCompetition } from "../db/repositories/competitionRepository";
import { getComparisonsByCompetition } from "../db/repositories/comparisonRepository";
import { getReportByCompetition } from "../db/repositories/reportRepository";
import { computeRankings } from "../logic/rating/elo";
import type { Competition } from "../types/competition";
import type { RatingSnapshot, CompetitionReport } from "../types/report";
import { generateReport } from "../logic/analytics/reportBuilder";
import { createReport } from "../db/repositories/reportRepository";
import { FileDown, BarChart3 } from "lucide-react";

const confLabel = (c: number) => { if (c >= 90) return "高可信"; if (c >= 70) return "较可信"; if (c >= 40) return "中等"; return "低可信"; };
const confColor = (c: number) => { if (c >= 90) return "text-md-success"; if (c >= 70) return "text-md-primary"; if (c >= 40) return "text-md-warning"; return "text-md-error"; };

export function CompetitionResultsPage() {
  const { page, navigate } = useNavigation();
  const projectId = page.route === "competition-results" ? page.projectId : "";
  const competitionId = page.route === "competition-results" ? page.competitionId : "";
  const [competition, setCompetition] = useState<Competition | null>(null);
  const [ratings, setRatings] = useState<RatingSnapshot[]>([]);
  const [report, setReport] = useState<CompetitionReport | null>(null);
  const [sortBy, setSortBy] = useState<"rating" | "confidence" | "matches">("rating");
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    if (!competitionId || !projectId) return;
    (async () => {
      const comp = await getCompetition(competitionId); if (!comp) return; setCompetition(comp);
      const comps = await getComparisonsByCompetition(competitionId);
      setRatings(computeRankings(comp.participantItemIds, comps));
      setReport(await getReportByCompetition(competitionId) || null);
    })();
  }, [competitionId, projectId]);

  const handleGenerateReport = async () => {
    if (!competition || !projectId || generating) return; setGenerating(true);
    const comps = await getComparisonsByCompetition(competition.id);
    const r = await createReport(generateReport(competition, comps, ratings));
    setReport(r); setGenerating(false);
    navigate({ route: "competition-report", projectId, competitionId: competition.id });
  };

  const sorted = [...ratings].sort((a, b) => { if (sortBy === "rating") return b.rating - a.rating; if (sortBy === "confidence") return b.confidence - a.confidence; return b.matches - a.matches; });

  const handleExportCsv = () => {
    if (!competition) return;
    const rows = ["排名,名称,评分,可信度,胜,负,平,场次"];
    for (const r of ratings) { const name = competition.participantSnapshot.find((p) => p.itemId === r.itemId)?.name || r.itemId; rows.push(`${r.rank},${name},${r.rating},${r.confidence},${r.wins},${r.losses},${r.draws},${r.matches}`); }
    const blob = new Blob([rows.join("\n")], { type: "text/csv" }); const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = `排名-${competition.name}.csv`; a.click(); URL.revokeObjectURL(url);
  };

  if (!competition) return <p className="text-md-on-surface-variant">加载中...</p>;

  return (
    <div className="max-w-4xl mx-auto space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-medium text-md-on-surface" style={{ fontFamily: "'Google Sans', sans-serif" }}>比赛结果</h1>
          <p className="text-sm text-md-on-surface-variant mt-1">{competition.name} · {competition.dimension}</p>
        </div>
        <div className="flex gap-2">
          <button onClick={handleExportCsv} className="flex items-center gap-2 px-4 py-2.5 rounded-2xl text-sm font-medium text-md-on-tertiary-container bg-md-tertiary-container hover:brightness-110 transition-all">
            <FileDown size={18} /> 导出 CSV
          </button>
          {!report ? (
            <button onClick={handleGenerateReport} disabled={generating} className="flex items-center gap-2 px-4 py-2.5 rounded-2xl text-sm font-medium text-md-on-primary bg-md-primary hover:brightness-110 disabled:opacity-40 transition-all">
              <BarChart3 size={18} /> {generating ? "生成中..." : "生成分析报告"}
            </button>
          ) : (
            <button onClick={() => navigate({ route: "competition-report", projectId: projectId || "", competitionId: competition.id })} className="flex items-center gap-2 px-4 py-2.5 rounded-2xl text-sm font-medium text-md-on-secondary-container bg-md-secondary-container hover:brightness-110 transition-all">
              <FileDown size={18} /> 查看报告
            </button>
          )}
        </div>
      </div>

      <div className="flex gap-1.5 bg-md-surface-container-low rounded-2xl p-1">
        {([{ k: "rating" as const, l: "按评分" }, { k: "confidence" as const, l: "按可信度" }, { k: "matches" as const, l: "按场次" }]).map(({ k, l }) => (
          <button key={k} onClick={() => setSortBy(k)}
            className={`flex-1 py-2 rounded-xl text-xs font-medium transition-all ${sortBy === k ? "bg-md-secondary-container text-md-on-secondary-container shadow-sm" : "text-md-on-surface-variant hover:text-md-on-surface"}`}>
            {l}
          </button>
        ))}
      </div>

      <div className="bg-md-surface-container-low rounded-3xl overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-md-outline-variant text-left text-xs text-md-on-surface-variant font-medium">
              <th className="px-4 py-3 w-10">#</th><th className="px-4 py-3">名称</th><th className="px-4 py-3 text-right">评分</th><th className="px-4 py-3 text-right">可信度</th><th className="px-4 py-3 text-center">胜-负-平</th><th className="px-4 py-3 text-right">场次</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((r, i) => (
              <tr key={r.itemId} className="border-b border-md-outline-variant/50 hover:bg-md-surface-container-high transition-colors">
                <td className="px-4 py-3 text-md-outline">{i + 1}</td>
                <td className="px-4 py-3 text-md-on-surface truncate max-w-52">{competition.participantSnapshot.find((p) => p.itemId === r.itemId)?.name || r.itemId}</td>
                <td className="px-4 py-3 text-right font-mono text-md-on-surface">{r.rating}</td>
                <td className={`px-4 py-3 text-right font-mono ${confColor(r.confidence)}`}>{r.confidence} <span className="text-xs opacity-70">({confLabel(r.confidence)})</span></td>
                <td className="px-4 py-3 text-center text-md-outline font-mono">{r.wins}-{r.losses}-{r.draws}</td>
                <td className="px-4 py-3 text-right text-md-outline font-mono">{r.matches}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
