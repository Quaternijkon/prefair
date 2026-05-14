import { describe, expect, it } from "vitest";
import { buildWeightedRanking } from "./weightedScoring";
import type { DecisionCriterion } from "../../types/decision";

const criteria: DecisionCriterion[] = [
  {
    id: "quality",
    projectId: "project-1",
    name: "Quality",
    description: "Durability and polish",
    weight: 5,
    isDealbreaker: false,
    order: 0,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "price",
    projectId: "project-1",
    name: "Price",
    description: "Lower is better",
    weight: 3,
    isDealbreaker: false,
    order: 1,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
];

describe("buildWeightedRanking", () => {
  it("ranks options by weighted criterion contribution", () => {
    const ranking = buildWeightedRanking({
      criteria,
      scores: [
        { itemId: "a", criterionId: "quality", score: 5 },
        { itemId: "a", criterionId: "price", score: 2 },
        { itemId: "b", criterionId: "quality", score: 3 },
        { itemId: "b", criterionId: "price", score: 5 },
      ],
    });

    expect(ranking.map((entry) => entry.itemId)).toEqual(["a", "b"]);
    expect(ranking[0].weightedScore).toBeCloseTo(3.875, 3);
    expect(ranking[0].contributions).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ criterionId: "quality", weightedContribution: 3.125 }),
        expect.objectContaining({ criterionId: "price", weightedContribution: 0.75 }),
      ])
    );
  });

  it("surfaces conflicts when a top option is weak on a high-weight criterion", () => {
    const ranking = buildWeightedRanking({
      criteria,
      scores: [
        { itemId: "a", criterionId: "quality", score: 2 },
        { itemId: "a", criterionId: "price", score: 5 },
        { itemId: "b", criterionId: "quality", score: 4 },
        { itemId: "b", criterionId: "price", score: 1 },
      ],
    });

    expect(ranking[0].conflicts).toContain("Quality");
  });
});
