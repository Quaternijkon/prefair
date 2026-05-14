import { describe, it, expect } from "vitest";
import { computeRatings, computeRankings } from "./elo";
import type { Comparison } from "../../types/comparison";

describe("computeRatings", () => {
  it("should initialize all participants with default rating", () => {
    const ids = ["a", "b", "c"];
    const states = computeRatings(ids, []);
    expect(states.get("a")?.rating).toBe(1500);
    expect(states.get("b")?.rating).toBe(1500);
    expect(states.size).toBe(3);
  });

  it("winner rating should increase", () => {
    const ids = ["a", "b"];
    const comparisons: Comparison[] = [
      {
        id: "1",
        projectId: "p",
        competitionId: "c",
        leftItemId: "a",
        rightItemId: "b",
        result: "left_win",
        createdAt: new Date().toISOString(),
      },
    ];
    const states = computeRatings(ids, comparisons);
    expect(states.get("a")!.rating).toBeGreaterThan(1500);
    expect(states.get("b")!.rating).toBeLessThan(1500);
  });

  it("draw should make small adjustments", () => {
    const ids = ["a", "b"];
    const comparisons: Comparison[] = [
      {
        id: "1",
        projectId: "p",
        competitionId: "c",
        leftItemId: "a",
        rightItemId: "b",
        result: "draw",
        createdAt: new Date().toISOString(),
      },
    ];
    const states = computeRatings(ids, comparisons);
    // Both should be close to 1500
    expect(Math.abs(states.get("a")!.rating - 1500)).toBeLessThan(20);
    expect(Math.abs(states.get("b")!.rating - 1500)).toBeLessThan(20);
  });

  it("skip should not affect rating", () => {
    const ids = ["a", "b"];
    const comparisons: Comparison[] = [
      {
        id: "1",
        projectId: "p",
        competitionId: "c",
        leftItemId: "a",
        rightItemId: "b",
        result: "skip",
        createdAt: new Date().toISOString(),
      },
    ];
    const states = computeRatings(ids, comparisons);
    expect(states.get("a")!.rating).toBe(1500);
    expect(states.get("b")!.rating).toBe(1500);
    expect(states.get("a")!.skips).toBe(1);
  });
});

describe("computeRankings", () => {
  it("should sort by rating descending", () => {
    const ids = ["a", "b", "c"];
    const comparisons: Comparison[] = [
      {
        id: "1",
        projectId: "p",
        competitionId: "c",
        leftItemId: "a",
        rightItemId: "b",
        result: "left_win",
        createdAt: new Date().toISOString(),
      },
    ];
    const rankings = computeRankings(ids, comparisons);
    expect(rankings[0].itemId).toBe("a");
    expect(rankings[0].rating).toBeGreaterThan(rankings[1].rating);
  });

  it("returns non-zero confidence after items have been compared", () => {
    const ids = ["a", "b", "c"];
    const comparisons: Comparison[] = [
      {
        id: "1",
        projectId: "p",
        competitionId: "c",
        leftItemId: "a",
        rightItemId: "b",
        result: "left_win",
        createdAt: new Date().toISOString(),
      },
      {
        id: "2",
        projectId: "p",
        competitionId: "c",
        leftItemId: "a",
        rightItemId: "c",
        result: "left_win",
        createdAt: new Date().toISOString(),
      },
    ];

    const rankings = computeRankings(ids, comparisons);

    expect(rankings[0].confidence).toBeGreaterThan(0);
  });
});
