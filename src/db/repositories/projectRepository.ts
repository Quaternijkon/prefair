import { db } from "../db";
import type { Project } from "../../types/project";
import { generateId } from "../../utils/id";
import { now } from "../../utils/date";

export async function createProject(data: {
  name: string;
  description?: string;
  itemType: "image" | "text";
}): Promise<Project> {
  const project: Project = {
    id: generateId(),
    name: data.name,
    description: data.description,
    itemType: data.itemType,
    createdAt: now(),
    updatedAt: now(),
    schemaVersion: 2,
  };
  await db.projects.add(project);
  return project;
}

export async function getProject(id: string): Promise<Project | undefined> {
  return db.projects.get(id);
}

export async function getAllProjects(): Promise<Project[]> {
  return db.projects.orderBy("updatedAt").reverse().toArray();
}

export async function updateProject(
  id: string,
  data: Partial<Pick<Project, "name" | "description">>
): Promise<void> {
  await db.projects.update(id, { ...data, updatedAt: now() });
}

export async function setProjectExportedAt(id: string): Promise<void> {
  await db.projects.update(id, { lastExportedAt: now() });
}

export async function deleteProject(id: string): Promise<void> {
  const project = await db.projects.get(id);
  if (!project) return;
  await db.items.where("projectId").equals(id).delete();
  await db.assets.where("projectId").equals(id).delete();
  await db.decisionBriefs.where("projectId").equals(id).delete();
  await db.decisionCriteria.where("projectId").equals(id).delete();
  await db.optionReviewStates.where("projectId").equals(id).delete();
  await db.comparisonNotes.where("projectId").equals(id).delete();
  await db.decisionJournalEntries.where("projectId").equals(id).delete();
  const competitions = await db.competitions.where("projectId").equals(id).toArray();
  for (const c of competitions) {
    await db.comparisons.where("competitionId").equals(c.id).delete();
    await db.reports.where("competitionId").equals(c.id).delete();
  }
  await db.competitions.where("projectId").equals(id).delete();
  await db.projects.delete(id);
}
