import { describe, expect, it } from "vitest";
import { computeConfidence } from "./confidence";
import type { RatingSnapshot } from "../../types/report";
import type { Comparison } from "../../types/comparison";

function ranking(overrides: Partial<RatingSnapshot>): RatingSnapshot {
  return {
    itemId: "item",
    rank: 1,
    rating: 1500,
    uncertainty: 300,
    confidence: 0,
    wins: 0,
    losses: 0,
    draws: 0,
    skips: 0,
    matches: 0,
    ...overrides,
  };
}

describe("computeConfidence", () => {
  it("treats short smart-sampling sessions as useful instead of always low confidence", () => {
    const rankings = [
      ranking({ itemId: "a", rank: 1, rating: 1600, wins: 4, matches: 4 }),
      ranking({ itemId: "b", rank: 2, rating: 1540, wins: 3, losses: 1, matches: 4 }),
      ranking({ itemId: "c", rank: 3, rating: 1490, wins: 2, losses: 2, matches: 4 }),
      ranking({ itemId: "d", rank: 4, rating: 1430, losses: 4, matches: 4 }),
    ];

    const comparisons = Array.from({ length: 8 }, (_, index): Comparison => ({
      id: `comparison-${index}`,
      projectId: "project",
      competitionId: "competition",
      leftItemId: "a",
      rightItemId: "b",
      result: "left_win",
      createdAt: "2026-01-01T00:00:00.000Z",
    }));

    const scored = computeConfidence(rankings, comparisons, ["a", "b", "c", "d"], {
      mode: "smart_sampling",
      maxComparisons: 12,
      targetTopK: 3,
    });

    expect(scored[0].confidence).toBeGreaterThanOrEqual(70);
    expect(scored[1].confidence).toBeGreaterThanOrEqual(55);
  });
});
