import { describe, expect, it } from "vitest";
import {
  createDecisionDraftFromTemplate,
  defaultDecisionTemplates,
  getDefaultDecisionTemplate,
} from "./defaultDecisionTemplates";

describe("defaultDecisionTemplates", () => {
  it("ships built-in templates for common choice paralysis scenarios", () => {
    expect(defaultDecisionTemplates).toHaveLength(6);
    expect(defaultDecisionTemplates.every((template) => template.builtIn)).toBe(true);
    expect(defaultDecisionTemplates.map((template) => template.category)).toEqual(
      expect.arrayContaining(["purchase", "creative", "travel", "career", "lifestyle", "general"])
    );
  });

  it("creates an editable decision draft with brief and criteria defaults", () => {
    const draft = createDecisionDraftFromTemplate("purchase", "project-1");

    expect(draft.brief.projectId).toBe("project-1");
    expect(draft.brief.decisionType).toBe("purchase");
    expect(draft.brief.desiredOutcome).toBe("single");
    expect(draft.criteria).toHaveLength(5);
    expect(draft.criteria.map((criterion) => criterion.name)).toContain("Long-term value");
    expect(draft.criteria.every((criterion) => criterion.projectId === "project-1")).toBe(true);
  });

  it("falls back to the general template when an unknown template id is requested", () => {
    expect(getDefaultDecisionTemplate("missing-template").category).toBe("general");
  });
});
