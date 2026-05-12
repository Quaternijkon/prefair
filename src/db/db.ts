import Dexie, { type Table } from "dexie";
import type { Project } from "../types/project";
import type { DatasetItem } from "../types/item";
import type { AssetBlob } from "../types/asset";
import type { Competition } from "../types/competition";
import type { Comparison } from "../types/comparison";
import type { CompetitionReport } from "../types/report";

export class PairwiseDB extends Dexie {
  projects!: Table<Project, string>;
  items!: Table<DatasetItem, string>;
  assets!: Table<AssetBlob, string>;
  competitions!: Table<Competition, string>;
  comparisons!: Table<Comparison, string>;
  reports!: Table<CompetitionReport, string>;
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
  }
}

export const db = new PairwiseDB();
