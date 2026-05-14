import type { CompetitionMode } from "./competition";

export type DecisionType =
  | "purchase"
  | "creative"
  | "travel"
  | "career"
  | "learning"
  | "lifestyle"
  | "general";

export type DecisionOutcome = "single" | "top_k" | "ranked_list" | "elimination";
export type DecisionStakes = "low" | "medium" | "high";
export type OptionStage = "inbox" | "keep" | "maybe" | "drop" | "finalist" | "winner" | "archived";
export type JournalStatus = "decided" | "deferred" | "abandoned" | "reopened";

export interface DecisionBrief {
  id: string;
  projectId: string;
  title: string;
  decisionType: DecisionType;
  background: string;
  desiredOutcome: DecisionOutcome;
  stakes: DecisionStakes;
  deadlineAt?: string;
  constraints: string[];
  dealbreakers: string[];
  templateId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DecisionCriterion {
  id: string;
  projectId: string;
  briefId?: string;
  name: string;
  description: string;
  weight: number;
  isDealbreaker: boolean;
  order: number;
  createdAt: string;
  updatedAt: string;
}

export interface DecisionTemplateCriterion {
  name: string;
  description: string;
  weight: number;
  isDealbreaker?: boolean;
}

export interface DecisionTemplate {
  id: string;
  name: string;
  category: DecisionType;
  description: string;
  defaultMode: CompetitionMode;
  defaultOutcome: DecisionOutcome;
  defaultStakes: DecisionStakes;
  recommendedItemType: "image" | "text";
  criteria: DecisionTemplateCriterion[];
  itemFieldHints: string[];
  reportSections: string[];
  builtIn: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface OptionReviewState {
  itemId: string;
  projectId: string;
  stage: OptionStage;
  reason?: string;
  updatedAt: string;
}

export interface ComparisonNote {
  id: string;
  comparisonId: string;
  projectId: string;
  competitionId: string;
  winnerReason?: string;
  uncertaintyReason?: string;
  tags: string[];
  createdAt: string;
}

export interface DecisionJournalEntry {
  id: string;
  projectId: string;
  briefId?: string;
  selectedItemIds: string[];
  finalReason: string;
  status: JournalStatus;
  decidedAt: string;
  reviewAt?: string;
  satisfactionScore?: number;
  reviewNote?: string;
}

export interface BackupManifest {
  appVersion: string;
  schemaVersion: number;
  exportedAt: string;
  projectCount: number;
  itemCount: number;
  assetCount: number;
  templateCount: number;
  checksum?: string;
}
