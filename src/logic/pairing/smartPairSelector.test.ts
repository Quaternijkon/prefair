import { describe, expect, it } from "vitest";
import { selectNextPair } from "./smartPairSelector";
import type { Comparison } from "../../types/comparison";
import type { ParticipantSnapshot } from "../../types/competition";

function participant(itemId: string): ParticipantSnapshot {
  return { itemId, name: itemId, type: "text", tags: [], content: itemId };
}

function comparison(leftItemId: string, rightItemId: string, result: Comparison["result"]): Comparison {
  return {
    id: `${leftItemId}-${rightItemId}`,
    projectId: "project",
    competitionId: "competition",
    leftItemId,
    rightItemId,
    result,
    createdAt: "2026-01-01T00:00:00.000Z",
  };
}

describe("selectNextPair", () => {
  it("ends a single-elimination tournament when only one unbeaten participant remains", () => {
    const participants = ["a", "b", "c", "d"].map(participant);
    const comparisons = [
      comparison("a", "b", "left_win"),
      comparison("c", "d", "left_win"),
      comparison("a", "c", "left_win"),
    ];

    expect(selectNextPair(participants, comparisons, [], 1, "single_elimination")).toBeNull();
  });

  it("keeps round-robin from repeating an already compared pair", () => {
    const participants = ["a", "b", "c"].map(participant);
    const comparisons = [comparison("a", "b", "left_win"), comparison("a", "c", "left_win")];

    expect(selectNextPair(participants, comparisons, [], 3, "round_robin")).toEqual({
      leftItemId: "b",
      rightItemId: "c",
    });
  });
});
