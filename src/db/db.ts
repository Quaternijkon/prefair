import Dexie, { type Table } from "dexie";
import type { Project } from "../types/project";
import type { DatasetItem } from "../types/item";
import type { AssetBlob } from "../types/asset";
import type { Competition } from "../types/competition";
import type { Comparison } from "../types/comparison";
import type { CompetitionReport } from "../types/report";
import type {
  ComparisonNote,
  DecisionBrief,
  DecisionCriterion,
  DecisionJournalEntry,
  DecisionTemplate,
  OptionReviewState,
} from "../types/decision";

export class PairwiseDB extends Dexie {
  projects!: Table<Project, string>;
  items!: Table<DatasetItem, string>;
  assets!: Table<AssetBlob, string>;
  competitions!: Table<Competition, string>;
  comparisons!: Table<Comparison, string>;
  reports!: Table<CompetitionReport, string>;
  decisionBriefs!: Table<DecisionBrief, string>;
  decisionCriteria!: Table<DecisionCriterion, string>;
  decisionTemplates!: Table<DecisionTemplate, string>;
  optionReviewStates!: Table<OptionReviewState, string>;
  comparisonNotes!: Table<ComparisonNote, string>;
  decisionJournalEntries!: Table<DecisionJournalEntry, string>;
  settings!: Table<{ key: string; value: unknown }, string>;

  constructor() {
    super("pairwise-studio");
    this.version(1).stores({
      projects: "id, name, itemType, createdAt, updatedAt",
      items: "id, projectId, type, name, createdAt, updatedAt, deletedAt",
      assets: "id, projectId, itemId, createdAt",
      competitions: "id, projectId, status, mode, createdAt, completedAt",
      comparisons: "id, projectId, competitionId, createdAt",
      reports: "id, projectId, competitionId, generatedAt",
      settings: "key",
    });
    this.version(2).stores({
      projects: "id, name, itemType, createdAt, updatedAt",
      items: "id, projectId, type, name, createdAt, updatedAt, deletedAt",
      assets: "id, projectId, itemId, createdAt",
      competitions: "id, projectId, status, mode, createdAt, completedAt",
      comparisons: "id, projectId, competitionId, createdAt",
      reports: "id, projectId, competitionId, generatedAt",
      decisionBriefs: "id, projectId, decisionType, stakes, createdAt, updatedAt",
      decisionCriteria: "id, projectId, briefId, order, createdAt, updatedAt",
      decisionTemplates: "id, category, builtIn, updatedAt",
      optionReviewStates: "[projectId+itemId], projectId, itemId, stage, updatedAt",
      comparisonNotes: "id, comparisonId, projectId, competitionId, createdAt",
      decisionJournalEntries: "id, projectId, briefId, status, decidedAt, reviewAt",
      settings: "key",
    });
  }
}

export const db = new PairwiseDB();
