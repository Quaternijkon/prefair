import type { ItemType } from "./project";

export interface DatasetItem {
  id: string;
  projectId: string;
  type: ItemType;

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

  tags: string[];

  source?: {
    model?: string;
    prompt?: string;
    batch?: string;
    author?: string;
    note?: string;
  };

  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
}
