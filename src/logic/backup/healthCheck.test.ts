import { describe, expect, it } from "vitest";
import { runLocalHealthCheck } from "./healthCheck";

describe("runLocalHealthCheck", () => {
  it("summarizes local data and detects orphan assets", () => {
    const result = runLocalHealthCheck({
      projects: [{ id: "project-1", lastExportedAt: undefined }],
      items: [{ id: "item-1", projectId: "project-1", assetId: undefined, deletedAt: undefined }],
      assets: [{ id: "asset-1", projectId: "project-1", itemId: "missing", size: 2048 }],
      competitions: [{ id: "competition-1", projectId: "project-1", participantItemIds: ["item-1", "missing"] }],
      comparisons: [{ id: "comparison-1", competitionId: "competition-1", leftItemId: "item-1", rightItemId: "missing" }],
      reports: [],
      templates: [{ id: "general" }],
      now: "2026-05-15T00:00:00.000Z",
    });

    expect(result.summary.projectCount).toBe(1);
    expect(result.summary.itemCount).toBe(1);
    expect(result.summary.assetBytes).toBe(2048);
    expect(result.issues.map((issue) => issue.type)).toEqual(
      expect.arrayContaining(["orphan_asset", "missing_item_reference", "backup_missing"])
    );
  });
});
