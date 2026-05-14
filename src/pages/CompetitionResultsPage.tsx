import { useEffect, useState } from "react";
import { useNavigation } from "../stores/navigationStore";
import { getCompetition } from "../db/repositories/competitionRepository";
import { getComparisonsByCompetition } from "../db/repositories/comparisonRepository";
import { getReportByCompetition } from "../db/repositories/reportRepository";
import { computeRankings } from "../logic/rating/elo";
import type { Competition } from "../types/competition";
import type { RatingSnapshot, CompetitionReport } from "../types/report";
import { generateReport } from "../logic/analytics/reportBuilder";
import { computeConfidence } from "../logic/analytics/confidence";
import { createReport } from "../db/repositories/reportRepository";
import { downloadRankingCsv } from "../logic/export/exportRankingCsv";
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
      const rankings = computeRankings(comp.participantItemIds, comps);
      setRatings(computeConfidence(rankings, comps, comp.participantItemIds, {
        mode: comp.mode,
        maxComparisons: comp.settings.maxComparisons,
        targetTopK: comp.settings.targetTopK,
      }));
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

  const handleExportCsv = () => { if (competition) downloadRankingCsv(competition, ratings); };

  if (!competition) return <p className="text-md-on-surface-variant">加载中...</p>;

  return (
    <div className="mx-auto max-w-6xl space-y-6 animate-fade-in">
      <div className="hero-panel p-6">
        <div className="relative z-10 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <span className="accent-chip mb-3">Results</span>
          <h1 className="text-3xl font-semibold text-md-on-surface">比赛结果</h1>
          <p className="mt-2 text-sm text-md-on-surface-variant">{competition.name} · {competition.dimension}</p>
        </div>
        <div className="flex gap-2">
          <button onClick={handleExportCsv} className="secondary-action">
            <FileDown size={18} /> 导出 CSV
          </button>
          {!report ? (
            <button onClick={handleGenerateReport} disabled={generating} className="primary-action disabled:opacity-40">
              <BarChart3 size={18} /> {generating ? "生成中..." : "生成分析报告"}
            </button>
          ) : (
            <button onClick={() => navigate({ route: "competition-report", projectId: projectId || "", competitionId: competition.id })} className="primary-action">
              <FileDown size={18} /> 查看报告
            </button>
          )}
        </div>
        </div>
      </div>

      <div className="surface-card flex gap-1.5 p-1">
        {([{ k: "rating" as const, l: "按评分" }, { k: "confidence" as const, l: "按可信度" }, { k: "matches" as const, l: "按场次" }]).map(({ k, l }) => (
          <button key={k} onClick={() => setSortBy(k)}
            className={`flex-1 rounded-lg py-2 text-xs font-semibold transition-all ${sortBy === k ? "bg-md-primary-container text-md-on-primary-container shadow-sm" : "text-md-on-surface-variant hover:text-md-on-surface"}`}>
            {l}
          </button>
        ))}
      </div>

      <div className="surface-card overflow-hidden">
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
