import { db } from "../db";
import type { Competition, ParticipantSnapshot } from "../../types/competition";
import { generateId } from "../../utils/id";
import { now } from "../../utils/date";

export async function createCompetition(data: {
  projectId: string;
  name: string;
  description?: string;
  mode: Competition["mode"];
  dimension: string;
  participantItemIds: string[];
  participantSnapshot: ParticipantSnapshot[];
  settings: Competition["settings"];
}): Promise<Competition> {
  const competition: Competition = {
    id: generateId(),
    projectId: data.projectId,
    name: data.name,
    description: data.description,
    mode: data.mode,
    status: "draft",
    dimension: data.dimension,
    participantItemIds: data.participantItemIds,
    participantSnapshot: data.participantSnapshot,
    settings: data.settings,
    createdAt: now(),
  };
  await db.competitions.add(competition);
  return competition;
}

export async function getCompetition(id: string): Promise<Competition | undefined> {
  return db.competitions.get(id);
}

export async function getCompetitionsByProject(projectId: string): Promise<Competition[]> {
  return db.competitions
    .where("projectId")
    .equals(projectId)
    .sortBy("createdAt");
}

export async function updateCompetitionStatus(
  id: string,
  status: Competition["status"],
  extra?: { startedAt?: string; completedAt?: string }
): Promise<void> {
  await db.competitions.update(id, { status, ...extra });
}

export async function deleteCompetition(id: string): Promise<void> {
  await db.comparisons.where("competitionId").equals(id).delete();
  await db.reports.where("competitionId").equals(id).delete();
  await db.competitions.delete(id);
}
