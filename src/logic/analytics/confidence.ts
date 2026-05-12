import type { RatingSnapshot } from "../../types/report";

export function computeConfidence(
  rankings: RatingSnapshot[],
  _comparisons: unknown,
  participantIds: string[]
): RatingSnapshot[] {
  const recommendedMatches = Math.max(
    10,
    Math.round(participantIds.length * 1.5)
  );

  return rankings.map((r, index) => {
    const matchCountFactor = Math.min((r.matches / recommendedMatches) * 100, 100);

    let ratingGapFactor = 50;
    if (index > 0 && index < rankings.length - 1) {
      const gapAbove = rankings[index - 1].rating - r.rating;
      const gapBelow = r.rating - rankings[index + 1].rating;
      const avgGap = (gapAbove + gapBelow) / 2;
      ratingGapFactor = Math.min((avgGap / 50) * 100, 100);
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

    const coverageFactor = Math.min((r.matches / participantIds.length) * 100, 100);

    const confidence = Math.round(
      matchCountFactor * 0.35 +
        ratingGapFactor * 0.25 +
        consistencyFactor * 0.25 +
        coverageFactor * 0.15
    );

    return { ...r, confidence };
  });
}
