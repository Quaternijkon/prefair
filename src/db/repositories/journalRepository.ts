import { db } from "../db";
import type { DecisionJournalEntry, JournalStatus } from "../../types/decision";
import { generateId } from "../../utils/id";
import { now } from "../../utils/date";

export async function createDecisionJournalEntry(data: {
  projectId: string;
  briefId?: string;
  selectedItemIds: string[];
  finalReason: string;
  status: JournalStatus;
  reviewAt?: string;
}): Promise<DecisionJournalEntry> {
  const entry: DecisionJournalEntry = {
    id: generateId(),
    projectId: data.projectId,
    briefId: data.briefId,
    selectedItemIds: data.selectedItemIds,
    finalReason: data.finalReason,
    status: data.status,
    decidedAt: now(),
    reviewAt: data.reviewAt,
  };
  await db.decisionJournalEntries.add(entry);
  return entry;
}

export async function updateDecisionJournalReview(
  id: string,
  data: Pick<DecisionJournalEntry, "satisfactionScore" | "reviewNote">
): Promise<void> {
  await db.decisionJournalEntries.update(id, data);
}

export async function getDecisionJournalEntries(projectId?: string): Promise<DecisionJournalEntry[]> {
  if (projectId) {
    const entries = await db.decisionJournalEntries.where("projectId").equals(projectId).toArray();
    return entries.sort((a, b) => b.decidedAt.localeCompare(a.decidedAt));
  }
  return db.decisionJournalEntries.orderBy("decidedAt").reverse().toArray();
}

export async function getLatestDecisionJournalEntry(
  projectId: string
): Promise<DecisionJournalEntry | undefined> {
  return db.decisionJournalEntries.where("projectId").equals(projectId).last();
}
