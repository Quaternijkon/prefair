export interface AssetBlob {
  id: string;
  projectId: string;
  itemId: string;
  blob: Blob;
  mimeType: string;
  createdAt: string;
}

export interface ExportManifest {
  appName: "Pairwise Studio";
  schemaVersion: number;
  exportedAt: string;
  projectId: string;
  projectName: string;
  itemType: string;
}
