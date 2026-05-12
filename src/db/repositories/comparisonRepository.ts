import { db } from "../db";
import type { Comparison, ComparisonResult } from "../../types/comparison";
import { generateId } from "../../utils/id";
import { now } from "../../utils/date";

export async function createComparison(data: {
  projectId: string;
  competitionId: string;
  leftItemId: string;
  rightItemId: string;
  result: ComparisonResult;
  durationMs?: number;
}): Promise<Comparison> {
  const comparison: Comparison = {
    id: generateId(),
    projectId: data.projectId,
    competitionId: data.competitionId,
    leftItemId: data.leftItemId,
    rightItemId: data.rightItemId,
    result: data.result,
    durationMs: data.durationMs,
    createdAt: now(),
  };
  await db.comparisons.add(comparison);
  return comparison;
}

export async function getComparison(id: string): Promise<Comparison | undefined> {
  return db.comparisons.get(id);
}

export async function getComparisonsByCompetition(
  competitionId: string
): Promise<Comparison[]> {
  return db.comparisons
    .where("competitionId")
    .equals(competitionId)
    .sortBy("createdAt");
}

export async function getLatestComparison(
  competitionId: string
): Promise<Comparison | undefined> {
  return db.comparisons
    .where("competitionId")
    .equals(competitionId)
    .last();
}

export async function deleteComparison(id: string): Promise<void> {
  await db.comparisons.delete(id);
}

export async function deleteComparisonsByCompetition(
  competitionId: string
): Promise<void> {
  await db.comparisons.where("competitionId").equals(competitionId).delete();
}

export async function countComparisonsByCompetition(
  competitionId: string
): Promise<number> {
  return db.comparisons.where("competitionId").equals(competitionId).count();
}
