import type { Comparison } from "../../types/comparison";
import type { ParticipantSnapshot } from "../../types/competition";
import type { RatingSnapshot } from "../../types/report";

interface PairCandidate {
  leftItemId: string;
  rightItemId: string;
  score: number;
}

export function selectNextPair(
  participants: ParticipantSnapshot[],
  comparisons: Comparison[],
  ratings: RatingSnapshot[],
  targetTopK?: number
): { leftItemId: string; rightItemId: string } | null {
  const ids = participants.map((p) => p.itemId);
  if (ids.length < 2) return null;

  const ratingMap = new Map(ratings.map((r) => [r.itemId, r]));
  const comparisonMap = new Map<string, number>();

  for (const comp of comparisons) {
    const pairKey = [comp.leftItemId, comp.rightItemId].sort().join("::");
    comparisonMap.set(pairKey, (comparisonMap.get(pairKey) || 0) + 1);
  }

  const matchCounts = new Map<string, number>();
  const lastSeen = new Map<string, number>();

  for (let i = 0; i < comparisons.length; i++) {
    const comp = comparisons[i];
    if (comp.result !== "skip") {
      matchCounts.set(comp.leftItemId, (matchCounts.get(comp.leftItemId) || 0) + 1);
      matchCounts.set(comp.rightItemId, (matchCounts.get(comp.rightItemId) || 0) + 1);
    }
    lastSeen.set(comp.leftItemId, i);
    lastSeen.set(comp.rightItemId, i);
  }

  const candidates: PairCandidate[] = [];
  const k = targetTopK && targetTopK > 0 ? targetTopK : 10;

  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j < Math.min(i + 15, ids.length); j++) {
      const leftId = ids[i];
      const rightId = ids[j];

      const ratingA = ratingMap.get(leftId);
      const ratingB = ratingMap.get(rightId);
      const matchesA = matchCounts.get(leftId) || 0;
      const matchesB = matchCounts.get(rightId) || 0;

      const pairKey = [leftId, rightId].sort().join("::");
      const seenCount = comparisonMap.get(pairKey) || 0;

      let score = 0;

      const maxMatches = Math.max(matchesA, matchesB, 1);
      const minMatches = Math.min(matchesA, matchesB);
      const underCompared = 1 - Math.min(minMatches / Math.max(maxMatches, 1), 1);
      score += underCompared * 0.35;

      if (ratingA && ratingB) {
        const ratingDiff = Math.abs(ratingA.rating - ratingB.rating);
        const closeness = 1 - Math.min(ratingDiff / 400, 1);
        score += closeness * 0.30;
      }

      if (ratingA && ratingB && targetTopK && targetTopK > 0) {
        const rankA = ratingA.rank;
        const rankB = ratingB.rank;
        const nearBoundary =
          (Math.abs(rankA - k) <= 3 || Math.abs(rankB - k) <= 3) ? 1 : 0.5;
        score += nearBoundary * 0.20;
      }

      const lastA = lastSeen.get(leftId) ?? -1;
      const lastB = lastSeen.get(rightId) ?? -1;
      const totalComparisons = comparisons.length;
      const freshness =
        (totalComparisons - Math.max(lastA, lastB)) / Math.max(totalComparisons, 1);
      score += freshness * 0.15;

      score -= seenCount * 0.1;

      candidates.push({ leftItemId: leftId, rightItemId: rightId, score });
    }
  }

  if (candidates.length === 0) return null;

  candidates.sort((a, b) => b.score - a.score);
  const best = candidates[0];

  return Math.random() > 0.5
    ? { leftItemId: best.leftItemId, rightItemId: best.rightItemId }
    : { leftItemId: best.rightItemId, rightItemId: best.leftItemId };
}
