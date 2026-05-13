import { saveAs } from "file-saver";
import type { Competition } from "../../types/competition";
import type { CompetitionReport } from "../../types/report";
import { sanitizeFileName } from "../../utils/file";

export function buildReportMarkdown(competition: Competition, report: CompetitionReport): string {
  const lines = [
    `# ${competition.name}`,
    "",
    `- **评价维度**: ${competition.dimension}`,
    `- **模式**: ${competition.mode}`,
    `- **参赛**: ${report.summary.participantCount}`,
    `- **比较**: ${report.summary.comparisonCount}`,
    "",
    "## 排名",
    "| # | 名称 | 评分 | 可信度 | 胜-负-平 |",
    "|---|------|------|--------|----------|",
  ];

  for (const ranking of report.rankings) {
    const name = escapeMarkdownTableCell(findItemName(competition, ranking.itemId));
    lines.push(`| ${ranking.rank} | ${name} | ${ranking.rating} | ${ranking.confidence} | ${ranking.wins}-${ranking.losses}-${ranking.draws} |`);
  }

  lines.push("", "## 洞察");

  for (const insight of report.insights) {
    lines.push(`### ${insight.title}`, insight.description, "");
  }

  return lines.join("\n");
}

export function downloadReportMarkdown(competition: Competition, report: CompetitionReport): void {
  const blob = new Blob([buildReportMarkdown(competition, report)], { type: "text/markdown;charset=utf-8" });
  saveAs(blob, `报告-${sanitizeFileName(competition.name)}.md`);
}

function findItemName(competition: Competition, itemId: string): string {
  return competition.participantSnapshot.find((participant) => participant.itemId === itemId)?.name || itemId;
}

function escapeMarkdownTableCell(value: string): string {
  return value.replace(/\|/g, "\\|").replace(/\r?\n/g, " ");
}
