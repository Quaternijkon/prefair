import { describe, expect, it } from "vitest";
import { getCompetitionModePreset } from "./modePresets";

describe("getCompetitionModePreset", () => {
  it("keeps quick modes short enough for large candidate sets", () => {
    expect(getCompetitionModePreset("single_elimination", 16).maxComparisons).toBe(15);
    expect(getCompetitionModePreset("smart_sampling", 30).maxComparisons).toBeLessThanOrEqual(90);
  });

  it("uses an exhaustive budget only for round robin", () => {
    expect(getCompetitionModePreset("round_robin", 10).maxComparisons).toBe(45);
    expect(getCompetitionModePreset("elo_ladder", 10).maxComparisons).toBeLessThan(45);
  });
});
