import { db } from "../db";
import type { AssetBlob } from "../../types/asset";
import { generateId } from "../../utils/id";
import { now } from "../../utils/date";

export async function createAsset(
  projectId: string,
  itemId: string,
  blob: Blob,
  mimeType: string
): Promise<AssetBlob> {
  const asset: AssetBlob = {
    id: generateId(),
    projectId,
    itemId,
    blob,
    mimeType,
    createdAt: now(),
  };
  await db.assets.add(asset);
  return asset;
}

export async function getAsset(id: string): Promise<AssetBlob | undefined> {
  return db.assets.get(id);
}

export async function getAssetByItemId(itemId: string): Promise<AssetBlob | undefined> {
  return db.assets.where("itemId").equals(itemId).first();
}

export async function getAssetsByProject(projectId: string): Promise<AssetBlob[]> {
  return db.assets.where("projectId").equals(projectId).toArray();
}

export async function deleteAsset(id: string): Promise<void> {
  await db.assets.delete(id);
}

export async function deleteAssetsByItem(itemId: string): Promise<void> {
  await db.assets.where("itemId").equals(itemId).delete();
}

export async function deleteAssetsByProject(projectId: string): Promise<void> {
  await db.assets.where("projectId").equals(projectId).delete();
}
