import { describe, expect, it } from "vitest";
import { buildRankingCsv } from "./exportRankingCsv";
import type { Competition } from "../../types/competition";
import type { RatingSnapshot } from "../../types/report";

const competition: Competition = {
  id: "competition-1",
  projectId: "project-1",
  name: "Name Test",
  mode: "elo_ladder",
  status: "completed",
  dimension: "整体最佳",
  participantItemIds: ["item-1"],
  participantSnapshot: [
    {
      itemId: "item-1",
      name: 'Alpha, "quoted"',
      type: "text",
      tags: [],
      content: "Alpha",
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

const rankings: RatingSnapshot[] = [
  {
    itemId: "item-1",
    rank: 1,
    rating: 1532,
    uncertainty: 320,
    confidence: 76,
    wins: 3,
    losses: 1,
    draws: 2,
    skips: 0,
    matches: 6,
  },
];

describe("buildRankingCsv", () => {
  it("escapes candidate names and writes ranking columns", () => {
    const csv = buildRankingCsv(competition, rankings);

    expect(csv).toBe([
      "排名,名称,评分,可信度,胜,负,平,场次",
      '1,"Alpha, ""quoted""",1532,76,3,1,2,6',
    ].join("\n"));
  });
});
