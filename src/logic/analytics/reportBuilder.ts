import type { Comparison } from "../../types/comparison";
import type { Competition } from "../../types/competition";
import type { CompetitionReport, RatingSnapshot } from "../../types/report";
import { computeConfidence } from "./confidence";
import { generateInsights } from "./insights";
import { now } from "../../utils/date";

function buildScoreDistribution(ratings: RatingSnapshot[]): Array<{ bucket: string; count: number }> {
  if (ratings.length === 0) return [];
  const minRating = Math.min(...ratings.map((r) => r.rating));
  const maxRating = Math.max(...ratings.map((r) => r.rating));
  const range = maxRating - minRating || 100;
  const bucketSize = range / 8;

  const buckets: Array<{ bucket: string; count: number }> = [];
  for (let i = 0; i < 8; i++) {
    const low = Math.round(minRating + bucketSize * i);
    const high = Math.round(minRating + bucketSize * (i + 1));
    buckets.push({ bucket: `${low}-${high}`, count: 0 });
  }

  for (const r of ratings) {
    const idx = Math.min(Math.floor((r.rating - minRating) / bucketSize), 7);
    if (idx >= 0 && idx < buckets.length) {
      buckets[idx].count++;
    }
  }

  return buckets.filter((b) => b.count > 0);
}

function buildWinLossData(ratings: RatingSnapshot[]): Array<{ itemId: string; wins: number; losses: number; draws: number }> {
  return ratings.map((r) => ({
    itemId: r.itemId,
    wins: r.wins,
    losses: r.losses,
    draws: r.draws,
  }));
}

function buildConfidenceData(ratings: RatingSnapshot[]): Array<{ itemId: string; rank: number; confidence: number }> {
  return ratings.map((r) => ({
    itemId: r.itemId,
    rank: r.rank,
    confidence: r.confidence,
  }));
}

export function generateReport(
  competition: Competition,
  comparisons: Comparison[],
  rankings: RatingSnapshot[]
): Omit<CompetitionReport, "id"> {
  const ratingsWithConfidence = computeConfidence(rankings, comparisons, competition.participantItemIds, {
    mode: competition.mode,
    maxComparisons: competition.settings.maxComparisons,
    targetTopK: competition.settings.targetTopK,
  });

  const validComparisons = comparisons.filter((c) => c.result !== "skip" && c.result !== "unsure");
  const totalDuration = comparisons.reduce((sum, c) => sum + (c.durationMs || 0), 0);
  const avgDecision = validComparisons.length > 0 ? totalDuration / validComparisons.length / 1000 : undefined;

  const startedAt = competition.startedAt ? new Date(competition.startedAt) : null;
  const completedAt = competition.completedAt ? new Date(competition.completedAt) : new Date();
  const durationMinutes = startedAt ? Math.round((completedAt.getTime() - startedAt.getTime()) / 60000) : undefined;

  const topK = competition.settings.targetTopK || 10;
  const topKSlice = ratingsWithConfidence.slice(0, Math.min(topK, ratingsWithConfidence.length));
  const topKStability = topKSlice.length > 0
    ? Math.round(topKSlice.reduce((s, r) => s + r.confidence, 0) / topKSlice.length)
    : 0;

  const insights = generateInsights(ratingsWithConfidence, comparisons, competition);

  const report: Omit<CompetitionReport, "id"> = {
    projectId: competition.projectId,
    competitionId: competition.id,
    generatedAt: now(),
    summary: {
      participantCount: competition.participantItemIds.length,
      comparisonCount: validComparisons.length,
      durationMinutes,
      averageDecisionSeconds: avgDecision,
      topKStability,
    },
    rankings: ratingsWithConfidence,
    insights,
    chartData: {
      scoreDistribution: buildScoreDistribution(ratingsWithConfidence),
      winLoss: buildWinLossData(ratingsWithConfidence),
      confidence: buildConfidenceData(ratingsWithConfidence),
    },
  };

  return report;
}
