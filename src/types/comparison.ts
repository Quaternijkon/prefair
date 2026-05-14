export type ComparisonResult = "left_win" | "right_win" | "draw" | "both_bad" | "skip" | "unsure";

export interface Comparison {
  id: string;
  projectId: string;
  competitionId: string;

  leftItemId: string;
  rightItemId: string;
  result: ComparisonResult;

  durationMs?: number;
  createdAt: string;
}
