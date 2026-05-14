import type { DecisionCriterion } from "../../types/decision";

export interface CriterionScore {
  itemId: string;
  criterionId: string;
  score: number;
}

export interface CriterionContribution {
  criterionId: string;
  criterionName: string;
  rawScore: number;
  weight: number;
  weightedContribution: number;
}

export interface WeightedRankingEntry {
  itemId: string;
  weightedScore: number;
  rank: number;
  contributions: CriterionContribution[];
  conflicts: string[];
}

export function buildWeightedRanking(input: {
  criteria: DecisionCriterion[];
  scores: CriterionScore[];
}): WeightedRankingEntry[] {
  const activeCriteria = input.criteria
    .filter((criterion) => criterion.weight > 0)
    .sort((a, b) => a.order - b.order);
  const totalWeight = activeCriteria.reduce((sum, criterion) => sum + criterion.weight, 0) || 1;
  const itemIds = Array.from(new Set(input.scores.map((score) => score.itemId)));

  const entries = itemIds.map((itemId) => {
    const contributions = activeCriteria.map((criterion) => {
      const score = input.scores.find(
        (candidate) => candidate.itemId === itemId && candidate.criterionId === criterion.id
      )?.score ?? 0;
      const normalizedScore = clamp(score, 0, 5);
      const weightedContribution = (normalizedScore * criterion.weight) / totalWeight;

      return {
        criterionId: criterion.id,
        criterionName: criterion.name,
        rawScore: normalizedScore,
        weight: criterion.weight,
        weightedContribution,
      };
    });

    const weightedScore = contributions.reduce(
      (sum, contribution) => sum + contribution.weightedContribution,
      0
    );
    const conflicts = contributions
      .filter((contribution) => contribution.weight >= 4 && contribution.rawScore <= 2)
      .map((contribution) => contribution.criterionName);

    return {
      itemId,
      weightedScore,
      rank: 0,
      contributions,
      conflicts,
    };
  });

  return entries
    .sort((a, b) => b.weightedScore - a.weightedScore)
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}
