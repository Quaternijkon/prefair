import type { RatingSnapshot } from "../../types/report";
import type { CompetitionMode } from "../../types/competition";

interface ConfidenceContext {
  mode?: CompetitionMode;
  maxComparisons?: number;
  targetTopK?: number;
}

export function computeConfidence(
  rankings: RatingSnapshot[],
  comparisons: unknown,
  participantIds: string[],
  context: ConfidenceContext = {}
): RatingSnapshot[] {
  const validComparisonCount = Array.isArray(comparisons)
    ? comparisons.filter((comparison) => {
        const result = (comparison as { result?: string }).result;
        return comparison && result !== "skip" && result !== "unsure";
      }).length
    : 0;
  const participantCount = Math.max(participantIds.length, 1);
  const targetTopK = context.targetTopK && context.targetTopK > 0
    ? Math.min(context.targetTopK, participantCount)
    : Math.min(5, participantCount);
  const recommendedMatches = getRecommendedMatches(
    context.mode,
    participantCount,
    context.maxComparisons
  );
  const budgetFactor = context.maxComparisons && context.maxComparisons > 0
    ? Math.min((validComparisonCount / context.maxComparisons) * 100, 100)
    : Math.min((validComparisonCount / Math.max(participantCount * 2, 1)) * 100, 100);

  return rankings.map((r, index) => {
    const matchCountFactor = Math.min((r.matches / recommendedMatches) * 100, 100);

    let ratingGapFactor = 50;
    if (index === 0 && rankings.length > 1) {
      const gapBelow = r.rating - rankings[index + 1].rating;
      ratingGapFactor = Math.min((gapBelow / 45) * 100, 100);
    } else if (index === rankings.length - 1 && rankings.length > 1) {
      const gapAbove = rankings[index - 1].rating - r.rating;
      ratingGapFactor = Math.min((gapAbove / 45) * 100, 100);
    } else if (index > 0 && index < rankings.length - 1) {
      const gapAbove = rankings[index - 1].rating - r.rating;
      const gapBelow = r.rating - rankings[index + 1].rating;
      const avgGap = (gapAbove + gapBelow) / 2;
      ratingGapFactor = Math.min((avgGap / 45) * 100, 100);
    }

    let consistencyFactor = 50;
    if (r.matches > 0) {
      const winRate = r.wins / Math.max(r.matches, 1);
      if (r.rating > 1500) {
        consistencyFactor = Math.min(winRate * 100, 100);
      } else {
        consistencyFactor = Math.min((1 - winRate) * 100, 100);
      }
    }

    const topWeight = r.rank <= targetTopK ? 1 : 0.85;

    const confidence = Math.round(
      (matchCountFactor * 0.40 +
        ratingGapFactor * 0.25 +
        consistencyFactor * 0.25 +
        budgetFactor * 0.10) *
        topWeight
    );

    return { ...r, confidence };
  });
}

function getRecommendedMatches(
  mode: CompetitionMode | undefined,
  participantCount: number,
  maxComparisons?: number
): number {
  if (mode === "single_elimination") return 1;
  if (mode === "round_robin") return Math.max(1, participantCount - 1);

  if (maxComparisons && maxComparisons > 0) {
    const expectedMatchesPerItem = (maxComparisons * 2) / participantCount;
    const multiplier = mode === "smart_sampling" ? 0.7 : 0.85;
    return Math.max(2, Math.ceil(expectedMatchesPerItem * multiplier));
  }

  if (mode === "swiss") return Math.max(3, Math.ceil(Math.log2(participantCount)) + 1);
  return Math.max(3, Math.ceil(Math.log2(participantCount)) * 2);
}
