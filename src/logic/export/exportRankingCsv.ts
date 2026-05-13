import { saveAs } from "file-saver";
import type { Competition } from "../../types/competition";
import type { RatingSnapshot } from "../../types/report";
import { sanitizeFileName } from "../../utils/file";

export function buildRankingCsv(competition: Competition, rankings: RatingSnapshot[]): string {
  const rows = ["排名,名称,评分,可信度,胜,负,平,场次"];

  for (const ranking of rankings) {
    const name = findItemName(competition, ranking.itemId);
    rows.push([
      ranking.rank,
      csvCell(name),
      ranking.rating,
      ranking.confidence,
      ranking.wins,
      ranking.losses,
      ranking.draws,
      ranking.matches,
    ].join(","));
  }

  return rows.join("\n");
}

export function downloadRankingCsv(competition: Competition, rankings: RatingSnapshot[]): void {
  const blob = new Blob([buildRankingCsv(competition, rankings)], { type: "text/csv;charset=utf-8" });
  saveAs(blob, `排名-${sanitizeFileName(competition.name)}.csv`);
}

function findItemName(competition: Competition, itemId: string): string {
  return competition.participantSnapshot.find((participant) => participant.itemId === itemId)?.name || itemId;
}

function csvCell(value: string): string {
  if (!/[",\n\r]/.test(value)) return value;
  return `"${value.replace(/"/g, '""')}"`;
}
