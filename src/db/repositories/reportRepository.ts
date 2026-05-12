import { db } from "../db";
import type { CompetitionReport } from "../../types/report";
import { generateId } from "../../utils/id";

export async function createReport(report: Omit<CompetitionReport, "id">): Promise<CompetitionReport> {
  const r: CompetitionReport = {
    ...report,
    id: generateId(),
  };
  await db.reports.add(r);
  return r;
}

export async function getReport(id: string): Promise<CompetitionReport | undefined> {
  return db.reports.get(id);
}

export async function getReportByCompetition(
  competitionId: string
): Promise<CompetitionReport | undefined> {
  return db.reports.where("competitionId").equals(competitionId).first();
}

export async function deleteReport(id: string): Promise<void> {
  await db.reports.delete(id);
}
