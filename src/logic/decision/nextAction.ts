import type { OptionStage } from "../../types/decision";

export interface DecisionStageCounts extends Record<OptionStage, number> {
  inbox: number;
  keep: number;
  maybe: number;
  drop: number;
  finalist: number;
  winner: number;
  archived: number;
}

export interface DecisionNextActionInput {
  totalOptions: number;
  stageCounts: DecisionStageCounts;
  comparisonCount: number;
  topKStability: number;
  hasBrief: boolean;
  hasCriteria: boolean;
}

export interface DecisionNextAction {
  stage: "brief" | "triage" | "shortlist" | "finals" | "decision" | "review";
  route:
    | "decision-setup"
    | "option-board"
    | "criteria-lab"
    | "competition-create"
    | "competition-results"
    | "decision-journal";
  title: string;
  description: string;
  minimumActionCount: number;
}

export function getDecisionNextAction(input: DecisionNextActionInput): DecisionNextAction {
  const activePool = input.stageCounts.keep + input.stageCounts.maybe + input.stageCounts.finalist;

  if (!input.hasBrief) {
    return {
      stage: "brief",
      route: "decision-setup",
      title: "Define the decision",
      description: "Write the question, outcome, and constraints before comparing options.",
      minimumActionCount: 3,
    };
  }

  if (input.totalOptions >= 10 && input.stageCounts.inbox > Math.max(4, activePool)) {
    return {
      stage: "triage",
      route: "option-board",
      title: "Triage the inbox",
      description: "Move obvious keeps, maybes, and drops before starting pairwise comparison.",
      minimumActionCount: Math.min(20, input.stageCounts.inbox),
    };
  }

  if (input.stageCounts.finalist >= 2 && input.comparisonCount >= 8 && input.topKStability >= 60) {
    return {
      stage: "decision",
      route: "decision-journal",
      title: "Commit the decision",
      description: "The useful signal is high enough. Save the choice and the reason instead of comparing endlessly.",
      minimumActionCount: 1,
    };
  }

  if (activePool >= 2 && input.comparisonCount === 0) {
    return {
      stage: "shortlist",
      route: "competition-create",
      title: "Run a short comparison session",
      description: "Use the current keep and maybe pool to create a focused comparison.",
      minimumActionCount: Math.min(12, Math.max(4, activePool)),
    };
  }

  if (input.hasCriteria && input.comparisonCount > 0 && input.topKStability < 60) {
    return {
      stage: "finals",
      route: "competition-results",
      title: "Review uncertainty",
      description: "Look at the close calls and add only the minimum extra comparisons.",
      minimumActionCount: 3,
    };
  }

  if (!input.hasCriteria && input.totalOptions >= 5) {
    return {
      stage: "finals",
      route: "criteria-lab",
      title: "Clarify criteria",
      description: "Add three to seven criteria before making a higher-stakes decision.",
      minimumActionCount: 3,
    };
  }

  return {
    stage: "decision",
    route: "decision-journal",
    title: "Save the decision",
    description: "Record the current best choice, why it wins, and when to review it.",
    minimumActionCount: 1,
  };
}
