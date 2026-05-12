import JSZip from "jszip";
import type { Project } from "../../types/project";
import type { DatasetItem } from "../../types/item";
import type { AssetBlob } from "../../types/asset";
import type { Competition } from "../../types/competition";
import type { Comparison } from "../../types/comparison";
import type { CompetitionReport } from "../../types/report";
import type { ExportManifest } from "../../types/asset";
import { now } from "../../utils/date";
import { sanitizeFileName } from "../../utils/file";
import { saveAs } from "file-saver";

export async function exportProject(data: {
  project: Project;
  items: DatasetItem[];
  assets: AssetBlob[];
  competitions: Competition[];
  comparisons: Comparison[];
  reports: CompetitionReport[];
}): Promise<void> {
  const zip = new JSZip();

  const manifest: ExportManifest = {
    appName: "Pairwise Studio",
    schemaVersion: data.project.schemaVersion,
    exportedAt: now(),
    projectId: data.project.id,
    projectName: data.project.name,
    itemType: data.project.itemType,
  };

  zip.file("manifest.json", JSON.stringify(manifest, null, 2));
  zip.file("project.json", JSON.stringify(data.project, null, 2));
  zip.file("items.json", JSON.stringify(data.items, null, 2));
  zip.file("competitions.json", JSON.stringify(data.competitions, null, 2));
  zip.file("comparisons.json", JSON.stringify(data.comparisons, null, 2));
  zip.file("reports.json", JSON.stringify(data.reports, null, 2));

  const assetsFolder = zip.folder("assets");
  if (assetsFolder) {
    for (const asset of data.assets) {
      const ext = asset.mimeType === "image/png" ? "png" : "jpg";
      assetsFolder.file(`${asset.id}.${ext}`, asset.blob);
    }
  }

  const blob = await zip.generateAsync({ type: "blob" });
  const fileName = `pairwise-${sanitizeFileName(data.project.name)}-${new Date().toISOString().slice(0, 10)}.pairwise-project.zip`;
  saveAs(blob, fileName);
}
