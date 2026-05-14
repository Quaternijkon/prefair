import JSZip from "jszip";
import { saveAs } from "file-saver";
import { db } from "../../db/db";
import { now } from "../../utils/date";
import type { BackupManifest } from "../../types/decision";

export async function exportAllLocalData(): Promise<void> {
  const [
    projects,
    items,
    assets,
    competitions,
    comparisons,
    reports,
    decisionBriefs,
    decisionCriteria,
    decisionTemplates,
    optionReviewStates,
    comparisonNotes,
    decisionJournalEntries,
  ] = await Promise.all([
    db.projects.toArray(),
    db.items.toArray(),
    db.assets.toArray(),
    db.competitions.toArray(),
    db.comparisons.toArray(),
    db.reports.toArray(),
    db.decisionBriefs.toArray(),
    db.decisionCriteria.toArray(),
    db.decisionTemplates.toArray(),
    db.optionReviewStates.toArray(),
    db.comparisonNotes.toArray(),
    db.decisionJournalEntries.toArray(),
  ]);

  const manifest: BackupManifest = {
    appVersion: "0.2.0",
    schemaVersion: 2,
    exportedAt: now(),
    projectCount: projects.length,
    itemCount: items.length,
    assetCount: assets.length,
    templateCount: decisionTemplates.length,
  };

  const zip = new JSZip();
  zip.file("backup-manifest.json", JSON.stringify(manifest, null, 2));
  zip.file("projects.json", JSON.stringify(projects, null, 2));
  zip.file("items.json", JSON.stringify(items, null, 2));
  zip.file("competitions.json", JSON.stringify(competitions, null, 2));
  zip.file("comparisons.json", JSON.stringify(comparisons, null, 2));
  zip.file("reports.json", JSON.stringify(reports, null, 2));
  zip.file("decision-briefs.json", JSON.stringify(decisionBriefs, null, 2));
  zip.file("decision-criteria.json", JSON.stringify(decisionCriteria, null, 2));
  zip.file("decision-templates.json", JSON.stringify(decisionTemplates, null, 2));
  zip.file("option-review-states.json", JSON.stringify(optionReviewStates, null, 2));
  zip.file("comparison-notes.json", JSON.stringify(comparisonNotes, null, 2));
  zip.file("decision-journal.json", JSON.stringify(decisionJournalEntries, null, 2));

  const assetsFolder = zip.folder("assets");
  if (assetsFolder) {
    for (const asset of assets) {
      const ext = asset.mimeType === "image/png" ? "png" : "jpg";
      assetsFolder.file(`${asset.id}.${ext}`, asset.blob);
    }
  }

  const blob = await zip.generateAsync({ type: "blob" });
  saveAs(blob, `pairwise-studio-backup-${new Date().toISOString().slice(0, 10)}.zip`);
}
