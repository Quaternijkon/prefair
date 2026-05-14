import { db } from "../../db/db";
import { getProject, setProjectExportedAt } from "../../db/repositories/projectRepository";
import { getItemsByProject } from "../../db/repositories/itemRepository";
import { getAssetsByProject } from "../../db/repositories/assetRepository";
import { getCompetitionsByProject } from "../../db/repositories/competitionRepository";
import { getComparisonsByCompetition } from "../../db/repositories/comparisonRepository";
import { getReportByCompetition } from "../../db/repositories/reportRepository";
import { exportProject } from "../export/exportProject";

export async function collectProjectExportData(projectId: string) {
  const project = await getProject(projectId);
  if (!project) throw new Error("Project not found");

  const items = await getItemsByProject(projectId, true);
  const assets = await getAssetsByProject(projectId);
  const competitions = await getCompetitionsByProject(projectId);
  const comparisons = [];
  const reports = [];
  for (const competition of competitions) {
    comparisons.push(...(await getComparisonsByCompetition(competition.id)));
    const report = await getReportByCompetition(competition.id);
    if (report) reports.push(report);
  }

  return {
    project,
    items,
    assets,
    competitions,
    comparisons,
    reports,
    decisionBriefs: await db.decisionBriefs.where("projectId").equals(projectId).toArray(),
    decisionCriteria: await db.decisionCriteria.where("projectId").equals(projectId).toArray(),
    decisionTemplates: await db.decisionTemplates.toArray(),
    optionReviewStates: await db.optionReviewStates.where("projectId").equals(projectId).toArray(),
    comparisonNotes: await db.comparisonNotes.where("projectId").equals(projectId).toArray(),
    decisionJournalEntries: await db.decisionJournalEntries.where("projectId").equals(projectId).toArray(),
  };
}

export async function exportProjectById(projectId: string): Promise<void> {
  await exportProject(await collectProjectExportData(projectId));
  await setProjectExportedAt(projectId);
}
