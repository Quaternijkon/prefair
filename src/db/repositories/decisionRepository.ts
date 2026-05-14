import { db } from "../db";
import type {
  ComparisonNote,
  DecisionBrief,
  DecisionCriterion,
  DecisionTemplate,
  OptionReviewState,
  OptionStage,
} from "../../types/decision";
import { generateId } from "../../utils/id";
import { now } from "../../utils/date";
import { defaultDecisionTemplates } from "../../logic/templates/defaultDecisionTemplates";

export async function seedDefaultDecisionTemplates(): Promise<void> {
  const existing = await db.decisionTemplates.where("builtIn").equals(1).count();
  if (existing >= defaultDecisionTemplates.length) return;
  await db.decisionTemplates.bulkPut(defaultDecisionTemplates);
}

export async function getDecisionTemplates(): Promise<DecisionTemplate[]> {
  await seedDefaultDecisionTemplates();
  return db.decisionTemplates.orderBy("category").toArray();
}

export async function getDecisionBrief(projectId: string): Promise<DecisionBrief | undefined> {
  return db.decisionBriefs.where("projectId").equals(projectId).first();
}

export async function createDecisionBrief(brief: DecisionBrief): Promise<DecisionBrief> {
  await db.decisionBriefs.add(brief);
  return brief;
}

export async function updateDecisionBrief(
  id: string,
  data: Partial<Pick<DecisionBrief, "title" | "background" | "desiredOutcome" | "stakes" | "deadlineAt" | "constraints" | "dealbreakers">>
): Promise<void> {
  await db.decisionBriefs.update(id, { ...data, updatedAt: now() });
}

export async function getDecisionCriteria(projectId: string): Promise<DecisionCriterion[]> {
  return db.decisionCriteria.where("projectId").equals(projectId).sortBy("order");
}

export async function bulkCreateDecisionCriteria(criteria: DecisionCriterion[]): Promise<void> {
  if (criteria.length === 0) return;
  await db.decisionCriteria.bulkAdd(criteria);
}

export async function createDecisionCriterion(data: {
  projectId: string;
  briefId?: string;
  name: string;
  description: string;
  weight: number;
  isDealbreaker?: boolean;
  order: number;
}): Promise<DecisionCriterion> {
  const timestamp = now();
  const criterion: DecisionCriterion = {
    id: generateId(),
    projectId: data.projectId,
    briefId: data.briefId,
    name: data.name,
    description: data.description,
    weight: data.weight,
    isDealbreaker: Boolean(data.isDealbreaker),
    order: data.order,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
  await db.decisionCriteria.add(criterion);
  return criterion;
}

export async function updateDecisionCriterion(
  id: string,
  data: Partial<Pick<DecisionCriterion, "name" | "description" | "weight" | "isDealbreaker" | "order">>
): Promise<void> {
  await db.decisionCriteria.update(id, { ...data, updatedAt: now() });
}

export async function deleteDecisionCriterion(id: string): Promise<void> {
  await db.decisionCriteria.delete(id);
}

export async function getOptionReviewStates(projectId: string): Promise<OptionReviewState[]> {
  return db.optionReviewStates.where("projectId").equals(projectId).toArray();
}

export async function getOptionReviewStateMap(projectId: string): Promise<Map<string, OptionReviewState>> {
  const states = await getOptionReviewStates(projectId);
  return new Map(states.map((state) => [state.itemId, state]));
}

export async function setOptionReviewStage(
  projectId: string,
  itemId: string,
  stage: OptionStage,
  reason?: string
): Promise<void> {
  const state: OptionReviewState = {
    projectId,
    itemId,
    stage,
    reason,
    updatedAt: now(),
  };
  await db.optionReviewStates.put(state);
}

export async function bulkSetOptionReviewStage(
  projectId: string,
  itemIds: string[],
  stage: OptionStage,
  reason?: string
): Promise<void> {
  if (itemIds.length === 0) return;
  const timestamp = now();
  await db.optionReviewStates.bulkPut(
    itemIds.map((itemId) => ({ projectId, itemId, stage, reason, updatedAt: timestamp }))
  );
}

export async function createComparisonNote(data: {
  comparisonId: string;
  projectId: string;
  competitionId: string;
  winnerReason?: string;
  uncertaintyReason?: string;
  tags?: string[];
}): Promise<ComparisonNote> {
  const note: ComparisonNote = {
    id: generateId(),
    comparisonId: data.comparisonId,
    projectId: data.projectId,
    competitionId: data.competitionId,
    winnerReason: data.winnerReason,
    uncertaintyReason: data.uncertaintyReason,
    tags: data.tags || [],
    createdAt: now(),
  };
  await db.comparisonNotes.add(note);
  return note;
}

export async function getComparisonNotesByCompetition(competitionId: string): Promise<ComparisonNote[]> {
  return db.comparisonNotes.where("competitionId").equals(competitionId).sortBy("createdAt");
}

export async function getAllComparisonNotesByProject(projectId: string): Promise<ComparisonNote[]> {
  return db.comparisonNotes.where("projectId").equals(projectId).sortBy("createdAt");
}
