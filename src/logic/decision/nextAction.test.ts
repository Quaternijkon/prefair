import { describe, expect, it } from "vitest";
import { getDecisionNextAction } from "./nextAction";

describe("getDecisionNextAction", () => {
  it("recommends triage before comparison when many options are still in inbox", () => {
    const action = getDecisionNextAction({
      totalOptions: 28,
      stageCounts: { inbox: 18, keep: 6, maybe: 4, drop: 0, finalist: 0, winner: 0, archived: 0 },
      comparisonCount: 0,
      topKStability: 0,
      hasBrief: true,
      hasCriteria: false,
    });

    expect(action.route).toBe("option-board");
    expect(action.stage).toBe("triage");
    expect(action.minimumActionCount).toBeLessThanOrEqual(20);
  });

  it("recommends a short comparison session after a shortlist is ready", () => {
    const action = getDecisionNextAction({
      totalOptions: 12,
      stageCounts: { inbox: 0, keep: 7, maybe: 3, drop: 2, finalist: 0, winner: 0, archived: 0 },
      comparisonCount: 0,
      topKStability: 0,
      hasBrief: true,
      hasCriteria: true,
    });

    expect(action.route).toBe("competition-create");
    expect(action.stage).toBe("shortlist");
  });

  it("asks for a decision commitment instead of endless comparison when the top is usable", () => {
    const action = getDecisionNextAction({
      totalOptions: 8,
      stageCounts: { inbox: 0, keep: 3, maybe: 1, drop: 4, finalist: 2, winner: 0, archived: 0 },
      comparisonCount: 14,
      topKStability: 68,
      hasBrief: true,
      hasCriteria: true,
    });

    expect(action.route).toBe("decision-journal");
    expect(action.stage).toBe("decision");
  });
});
