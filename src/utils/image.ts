import type { DatasetItem } from "../types/item";

export function getItemPreviewUrl(item: DatasetItem, assetBlob?: Blob): string | null {
  if (item.type === "image" && assetBlob) {
    return URL.createObjectURL(assetBlob);
  }
  return null;
}

export function revokePreviewUrl(url: string): void {
  URL.revokeObjectURL(url);
}
