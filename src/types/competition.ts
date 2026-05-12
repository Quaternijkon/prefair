export type CompetitionStatus = "draft" | "running" | "paused" | "completed" | "archived";

export type CompetitionMode =
  | "elo_ladder"
  | "smart_sampling"
  | "single_elimination"
  | "round_robin"
  | "swiss";

export interface ParticipantSnapshot {
  itemId: string;
  name: string;
  type: "image" | "text";
  tags: string[];
  source?: {
    model?: string;
    prompt?: string;
    batch?: string;
    author?: string;
    note?: string;
  };
  assetId?: string;
  content?: string;
}

export interface Competition {
  id: string;
  projectId: string;

  name: string;
  description?: string;
  mode: CompetitionMode;
  status: CompetitionStatus;

  dimension: string;
  participantItemIds: string[];

  participantSnapshot: ParticipantSnapshot[];

  settings: {
    targetTopK?: number;
    maxComparisons?: number;
    allowDraw: boolean;
    allowBothBad: boolean;
    blindMode: boolean;
    sessionSize: number;
  };

  createdAt: string;
  startedAt?: string;
  completedAt?: string;
}
