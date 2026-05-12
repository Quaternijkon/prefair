export type ItemType = "image" | "text";

export interface Project {
  id: string;
  name: string;
  description?: string;
  itemType: ItemType;
  createdAt: string;
  updatedAt: string;
  schemaVersion: number;
  lastExportedAt?: string;
}
