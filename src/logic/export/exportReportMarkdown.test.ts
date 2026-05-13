import { describe, expect, it } from "vitest";
import { buildReportMarkdown } from "./exportReportMarkdown";
import type { Competition } from "../../types/competition";
import type { CompetitionReport } from "../../types/report";

const competition: Competition = {
  id: "competition-1",
  projectId: "project-1",
  name: "封面方案评选",
  mode: "elo_ladder",
  status: "completed",
  dimension: "最适合封面",
  participantItemIds: ["item-1"],
  participantSnapshot: [
    {
      itemId: "item-1",
      name: "方案 A",
      type: "image",
      tags: ["封面"],
    },
  ],
  settings: {
    allowDraw: true,
    allowBothBad: true,
    blindMode: false,
    sessionSize: 20,
  },
  createdAt: "2026-01-01T00:00:00.000Z",
};

const report: CompetitionReport = {
  id: "report-1",
  projectId: "project-1",
  competitionId: "competition-1",
  generatedAt: "2026-01-02T00:00:00.000Z",
  summary: {
    participantCount: 1,
    comparisonCount: 4,
  },
  rankings: [
    {
      itemId: "item-1",
      rank: 1,
      rating: 1588,
      uncertainty: 300,
      confidence: 82,
      wins: 4,
      losses: 0,
      draws: 0,
      skips: 0,
      matches: 4,
    },
  ],
  insights: [
    {
      type: "stable_winner",
      title: "稳定冠军: 方案 A",
      description: "方案 A 胜率和可信度都较高。",
      itemIds: ["item-1"],
    },
  ],
  chartData: {
    scoreDistribution: [],
    winLoss: [],
    confidence: [],
  },
};

describe("buildReportMarkdown", () => {
  it("exports summary, rankings, and insights", () => {
    const markdown = buildReportMarkdown(competition, report);

    expect(markdown).toContain("# 封面方案评选");
    expect(markdown).toContain("- **评价维度**: 最适合封面");
    expect(markdown).toContain("| 1 | 方案 A | 1588 | 82 | 4-0-0 |");
    expect(markdown).toContain("### 稳定冠军: 方案 A");
    expect(markdown).toContain("方案 A 胜率和可信度都较高。");
  });
});
