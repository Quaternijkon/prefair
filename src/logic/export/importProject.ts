import JSZip from "jszip";
import type { Project } from "../../types/project";
import type { DatasetItem } from "../../types/item";
import type { AssetBlob } from "../../types/asset";
import type { Competition } from "../../types/competition";
import type { Comparison } from "../../types/comparison";
import type { CompetitionReport } from "../../types/report";
import type { ExportManifest } from "../../types/asset";
import type {
  ComparisonNote,
  DecisionBrief,
  DecisionCriterion,
  DecisionJournalEntry,
  DecisionTemplate,
  OptionReviewState,
} from "../../types/decision";
import { generateId } from "../../utils/id";
import { db } from "../../db/db";

export interface ImportedData {
  project: Project;
}

export async function importProject(file: File): Promise<ImportedData> {
  const zip = await JSZip.loadAsync(file);

  const manifestFile = zip.file("manifest.json");
  if (!manifestFile) throw new Error("Invalid project file: missing manifest.json");

  const manifest: ExportManifest = JSON.parse(await manifestFile.async("string"));
  if (manifest.appName !== "Pairwise Studio") {
    throw new Error("Invalid project file: not a Pairwise Studio export");
  }

  const newProjectId = generateId();
  const idMap = new Map<string, string>();
  idMap.set(manifest.projectId, newProjectId);

  const projectFile = zip.file("project.json");
  if (!projectFile) throw new Error("Invalid project file: missing project.json");
  const oldProject: Project = JSON.parse(await projectFile.async("string"));
  const project: Project = {
    ...oldProject,
    id: newProjectId,
    createdAt: oldProject.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    schemaVersion: Math.max(oldProject.schemaVersion || 1, 2),
    lastExportedAt: undefined,
  };

  const itemsFile = zip.file("items.json");
  const items: DatasetItem[] = [];
  if (itemsFile) {
    const oldItems: DatasetItem[] = JSON.parse(await itemsFile.async("string"));
    for (const oldItem of oldItems) {
      const newItemId = generateId();
      idMap.set(oldItem.id, newItemId);
      const newAssetId = oldItem.assetId ? generateId() : undefined;
      if (oldItem.assetId && newAssetId) {
        idMap.set(oldItem.assetId, newAssetId);
      }
      items.push({
        ...oldItem,
        id: newItemId,
        projectId: newProjectId,
        assetId: newAssetId || oldItem.assetId,
        deletedAt: undefined,
      });
    }
  }

  const compsFile = zip.file("competitions.json");
  const competitions: Competition[] = [];
  if (compsFile) {
    const oldComps: Competition[] = JSON.parse(await compsFile.async("string"));
    for (const oldComp of oldComps) {
      const newCompId = generateId();
      idMap.set(oldComp.id, newCompId);
      competitions.push({
        ...oldComp,
        id: newCompId,
        projectId: newProjectId,
        participantItemIds: oldComp.participantItemIds.map(
          (id) => idMap.get(id) || id
        ),
        participantSnapshot: oldComp.participantSnapshot.map((p) => ({
          ...p,
          itemId: idMap.get(p.itemId) || p.itemId,
          assetId: p.assetId ? idMap.get(p.assetId) || p.assetId : undefined,
        })),
      });
    }
  }

  const comparsFile = zip.file("comparisons.json");
  const comparisons: Comparison[] = [];
  if (comparsFile) {
    const oldCompars: Comparison[] = JSON.parse(await comparsFile.async("string"));
    for (const old of oldCompars) {
      const newComparisonId = generateId();
      idMap.set(old.id, newComparisonId);
      comparisons.push({
        ...old,
        id: newComparisonId,
        projectId: newProjectId,
        competitionId: idMap.get(old.competitionId) || old.competitionId,
        leftItemId: idMap.get(old.leftItemId) || old.leftItemId,
        rightItemId: idMap.get(old.rightItemId) || old.rightItemId,
      });
    }
  }

  const decisionBriefsFile = zip.file("decision-briefs.json");
  const decisionBriefs: DecisionBrief[] = [];
  if (decisionBriefsFile) {
    const oldBriefs: DecisionBrief[] = JSON.parse(await decisionBriefsFile.async("string"));
    for (const oldBrief of oldBriefs) {
      const newBriefId = generateId();
      idMap.set(oldBrief.id, newBriefId);
      decisionBriefs.push({
        ...oldBrief,
        id: newBriefId,
        projectId: newProjectId,
      });
    }
  }

  const decisionCriteriaFile = zip.file("decision-criteria.json");
  const decisionCriteria: DecisionCriterion[] = [];
  if (decisionCriteriaFile) {
    const oldCriteria: DecisionCriterion[] = JSON.parse(await decisionCriteriaFile.async("string"));
    for (const oldCriterion of oldCriteria) {
      decisionCriteria.push({
        ...oldCriterion,
        id: generateId(),
        projectId: newProjectId,
        briefId: oldCriterion.briefId ? idMap.get(oldCriterion.briefId) || oldCriterion.briefId : undefined,
      });
    }
  }

  const decisionTemplatesFile = zip.file("decision-templates.json");
  const decisionTemplates: DecisionTemplate[] = [];
  if (decisionTemplatesFile) {
    const oldTemplates: DecisionTemplate[] = JSON.parse(await decisionTemplatesFile.async("string"));
    decisionTemplates.push(...oldTemplates.filter((template) => !template.builtIn));
  }

  const optionReviewStatesFile = zip.file("option-review-states.json");
  const optionReviewStates: OptionReviewState[] = [];
  if (optionReviewStatesFile) {
    const oldStates: OptionReviewState[] = JSON.parse(await optionReviewStatesFile.async("string"));
    for (const oldState of oldStates) {
      const newItemId = idMap.get(oldState.itemId);
      if (!newItemId) continue;
      optionReviewStates.push({
        ...oldState,
        projectId: newProjectId,
        itemId: newItemId,
      });
    }
  }

  const comparisonNotesFile = zip.file("comparison-notes.json");
  const comparisonNotes: ComparisonNote[] = [];
  if (comparisonNotesFile) {
    const oldNotes: ComparisonNote[] = JSON.parse(await comparisonNotesFile.async("string"));
    for (const oldNote of oldNotes) {
      const newComparisonId = idMap.get(oldNote.comparisonId);
      const newCompetitionId = idMap.get(oldNote.competitionId);
      if (!newComparisonId || !newCompetitionId) continue;
      comparisonNotes.push({
        ...oldNote,
        id: generateId(),
        projectId: newProjectId,
        comparisonId: newComparisonId,
        competitionId: newCompetitionId,
      });
    }
  }

  const decisionJournalFile = zip.file("decision-journal.json");
  const decisionJournalEntries: DecisionJournalEntry[] = [];
  if (decisionJournalFile) {
    const oldEntries: DecisionJournalEntry[] = JSON.parse(await decisionJournalFile.async("string"));
    for (const oldEntry of oldEntries) {
      decisionJournalEntries.push({
        ...oldEntry,
        id: generateId(),
        projectId: newProjectId,
        briefId: oldEntry.briefId ? idMap.get(oldEntry.briefId) || oldEntry.briefId : undefined,
        selectedItemIds: oldEntry.selectedItemIds.map((itemId) => idMap.get(itemId) || itemId),
      });
    }
  }

  const reportsFile = zip.file("reports.json");
  const reports: CompetitionReport[] = [];
  if (reportsFile) {
    const oldReports: CompetitionReport[] = JSON.parse(await reportsFile.async("string"));
    for (const old of oldReports) {
      reports.push({
        ...old,
        id: generateId(),
        projectId: newProjectId,
        competitionId: idMap.get(old.competitionId) || old.competitionId,
        rankings: old.rankings.map((r) => ({
          ...r,
          itemId: idMap.get(r.itemId) || r.itemId,
        })),
        insights: old.insights.map((ins) => ({
          ...ins,
          itemIds: ins.itemIds?.map((id) => idMap.get(id) || id),
        })),
      });
    }
  }

  const assets: AssetBlob[] = [];
  const assetsFolder = zip.folder("assets");
  if (assetsFolder) {
    const assetFiles = Object.keys(zip.files).filter((name) =>
      name.startsWith("assets/") && !name.endsWith("/")
    );
    for (const assetPath of assetFiles) {
      const oldAssetId = assetPath.replace("assets/", "").replace(/\.(png|jpg)$/, "");
      const newAssetId = idMap.get(oldAssetId);
      if (!newAssetId) continue;
      const blob = await zip.file(assetPath)!.async("blob");
      const itemWithAsset = items.find((it) => it.assetId === newAssetId);
      assets.push({
        id: newAssetId,
        projectId: newProjectId,
        itemId: itemWithAsset?.id || "",
        blob,
        mimeType: assetPath.endsWith(".png") ? "image/png" : "image/jpeg",
        createdAt: new Date().toISOString(),
      });
    }
  }

  await db.projects.add(project);
  if (items.length > 0) await db.items.bulkAdd(items);
  if (assets.length > 0) await db.assets.bulkAdd(assets);
  if (competitions.length > 0) await db.competitions.bulkAdd(competitions);
  if (comparisons.length > 0) await db.comparisons.bulkAdd(comparisons);
  if (reports.length > 0) await db.reports.bulkAdd(reports);
  if (decisionBriefs.length > 0) await db.decisionBriefs.bulkAdd(decisionBriefs);
  if (decisionCriteria.length > 0) await db.decisionCriteria.bulkAdd(decisionCriteria);
  if (decisionTemplates.length > 0) await db.decisionTemplates.bulkPut(decisionTemplates);
  if (optionReviewStates.length > 0) await db.optionReviewStates.bulkPut(optionReviewStates);
  if (comparisonNotes.length > 0) await db.comparisonNotes.bulkAdd(comparisonNotes);
  if (decisionJournalEntries.length > 0) await db.decisionJournalEntries.bulkAdd(decisionJournalEntries);

  return { project };
}
