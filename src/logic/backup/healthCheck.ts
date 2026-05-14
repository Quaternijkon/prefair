export type HealthIssueType =
  | "orphan_asset"
  | "missing_item_reference"
  | "orphan_comparison"
  | "backup_missing"
  | "large_asset";

export interface HealthIssue {
  type: HealthIssueType;
  severity: "info" | "warning" | "danger";
  title: string;
  description: string;
  entityId?: string;
}

export interface LocalHealthInput {
  projects: Array<{ id: string; lastExportedAt?: string }>;
  items: Array<{ id: string; projectId: string; assetId?: string; deletedAt?: string }>;
  assets: Array<{ id: string; projectId: string; itemId: string; size?: number }>;
  competitions: Array<{ id: string; projectId: string; participantItemIds: string[] }>;
  comparisons: Array<{ id: string; competitionId: string; leftItemId: string; rightItemId: string }>;
  reports: Array<{ id: string }>;
  templates: Array<{ id: string }>;
  now: string;
}

export interface LocalHealthResult {
  summary: {
    projectCount: number;
    itemCount: number;
    assetCount: number;
    assetBytes: number;
    competitionCount: number;
    reportCount: number;
    templateCount: number;
  };
  issues: HealthIssue[];
}

export function runLocalHealthCheck(input: LocalHealthInput): LocalHealthResult {
  const itemIds = new Set(input.items.map((item) => item.id));
  const competitionIds = new Set(input.competitions.map((competition) => competition.id));
  const activeAssetIds = new Set(input.items.map((item) => item.assetId).filter(Boolean));
  const issues: HealthIssue[] = [];
  const nowTime = new Date(input.now).getTime();

  for (const asset of input.assets) {
    if (!itemIds.has(asset.itemId) || !activeAssetIds.has(asset.id)) {
      issues.push({
        type: "orphan_asset",
        severity: "warning",
        title: "Orphan asset",
        description: "An attachment is stored locally but no active option references it.",
        entityId: asset.id,
      });
    }

    if ((asset.size || 0) > 10 * 1024 * 1024) {
      issues.push({
        type: "large_asset",
        severity: "info",
        title: "Large local attachment",
        description: "A large attachment may make export packages heavy.",
        entityId: asset.id,
      });
    }
  }

  for (const competition of input.competitions) {
    const missing = competition.participantItemIds.find((itemId) => !itemIds.has(itemId));
    if (missing) {
      issues.push({
        type: "missing_item_reference",
        severity: "danger",
        title: "Missing option reference",
        description: "A competition points to an option that is no longer present.",
        entityId: competition.id,
      });
    }
  }

  for (const comparison of input.comparisons) {
    if (
      !competitionIds.has(comparison.competitionId) ||
      !itemIds.has(comparison.leftItemId) ||
      !itemIds.has(comparison.rightItemId)
    ) {
      issues.push({
        type: "orphan_comparison",
        severity: "warning",
        title: "Invalid comparison",
        description: "A comparison references a missing competition or option.",
        entityId: comparison.id,
      });
    }
  }

  for (const project of input.projects) {
    if (!project.lastExportedAt) {
      issues.push({
        type: "backup_missing",
        severity: "warning",
        title: "Project has not been exported",
        description: "Export this decision workspace to keep a local backup copy.",
        entityId: project.id,
      });
      continue;
    }

    const lastExportedTime = new Date(project.lastExportedAt).getTime();
    const daysSinceExport = Number.isFinite(lastExportedTime)
      ? (nowTime - lastExportedTime) / 86_400_000
      : Infinity;
    if (daysSinceExport > 14) {
      issues.push({
        type: "backup_missing",
        severity: "info",
        title: "Backup is stale",
        description: "This project has changed for more than two weeks without a fresh export.",
        entityId: project.id,
      });
    }
  }

  return {
    summary: {
      projectCount: input.projects.length,
      itemCount: input.items.filter((item) => !item.deletedAt).length,
      assetCount: input.assets.length,
      assetBytes: input.assets.reduce((sum, asset) => sum + (asset.size || 0), 0),
      competitionCount: input.competitions.length,
      reportCount: input.reports.length,
      templateCount: input.templates.length,
    },
    issues,
  };
}
