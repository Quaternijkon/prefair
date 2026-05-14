import { db } from "../db";
import type { DatasetItem } from "../../types/item";
import { generateId } from "../../utils/id";
import { now } from "../../utils/date";

export async function createItem(data: {
  projectId: string;
  type: "image" | "text";
  name: string;
  content?: string;
  url?: string;
  priceNote?: string;
  pros?: string;
  cons?: string;
  doubts?: string;
  fieldValues?: Record<string, string>;
  fileName?: string;
  fileSize?: number;
  mimeType?: string;
  width?: number;
  height?: number;
  assetId?: string;
  tags?: string[];
  source?: DatasetItem["source"];
}): Promise<DatasetItem> {
  const item: DatasetItem = {
    id: generateId(),
    projectId: data.projectId,
    type: data.type,
    name: data.name,
    content: data.content,
    url: data.url,
    priceNote: data.priceNote,
    pros: data.pros,
    cons: data.cons,
    doubts: data.doubts,
    fieldValues: data.fieldValues,
    fileName: data.fileName,
    fileSize: data.fileSize,
    mimeType: data.mimeType,
    width: data.width,
    height: data.height,
    assetId: data.assetId,
    tags: data.tags || [],
    source: data.source,
    createdAt: now(),
    updatedAt: now(),
  };
  await db.items.add(item);
  return item;
}

export async function getItem(id: string): Promise<DatasetItem | undefined> {
  return db.items.get(id);
}

export async function getItemsByProject(
  projectId: string,
  includeDeleted = false
): Promise<DatasetItem[]> {
  if (includeDeleted) {
    return db.items.where("projectId").equals(projectId).toArray();
  }
  return db.items
    .where("projectId")
    .equals(projectId)
    .filter((item) => !item.deletedAt)
    .toArray();
}

export async function updateItem(
  id: string,
  data: Partial<
    Pick<
      DatasetItem,
      "name" | "tags" | "content" | "source" | "url" | "priceNote" | "pros" | "cons" | "doubts" | "fieldValues"
    >
  >
): Promise<void> {
  await db.items.update(id, { ...data, updatedAt: now() });
}

export async function softDeleteItem(id: string): Promise<void> {
  await db.items.update(id, { deletedAt: now(), updatedAt: now() });
}

export async function deleteItemsByProject(projectId: string): Promise<void> {
  await db.items.where("projectId").equals(projectId).delete();
}
