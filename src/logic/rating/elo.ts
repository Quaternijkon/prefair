import type { Comparison } from "../../types/comparison";
import type { RatingSnapshot } from "../../types/report";

const INITIAL_RATING = 1500;
const INITIAL_UNCERTAINTY = 350;
const K = 32;

interface EloState {
  rating: number;
  uncertainty: number;
  wins: number;
  losses: number;
  draws: number;
  skips: number;
  matches: number;
}

export function computeRatings(
  participantIds: string[],
  comparisons: Comparison[]
): Map<string, EloState> {
  const states = new Map<string, EloState>();

  for (const id of participantIds) {
    states.set(id, {
      rating: INITIAL_RATING,
      uncertainty: INITIAL_UNCERTAINTY,
      wins: 0,
      losses: 0,
      draws: 0,
      skips: 0,
      matches: 0,
    });
  }

  for (const comp of comparisons) {
    const left = states.get(comp.leftItemId);
    const right = states.get(comp.rightItemId);
    if (!left || !right) continue;

    if (comp.result === "skip" || comp.result === "unsure") {
      left.skips++;
      right.skips++;
      continue;
    }

    left.matches++;
    right.matches++;

    const expectedLeft = 1 / (1 + Math.pow(10, (right.rating - left.rating) / 400));
    const expectedRight = 1 - expectedLeft;

    let scoreLeft: number;
    let scoreRight: number;

    switch (comp.result) {
      case "left_win":
        scoreLeft = 1;
        scoreRight = 0;
        left.wins++;
        right.losses++;
        break;
      case "right_win":
        scoreLeft = 0;
        scoreRight = 1;
        left.losses++;
        right.wins++;
        break;
      case "draw":
      case "both_bad":
        scoreLeft = 0.5;
        scoreRight = 0.5;
        left.draws++;
        right.draws++;
        break;
    }

    left.rating = left.rating + K * (scoreLeft! - expectedLeft);
    right.rating = right.rating + K * (scoreRight! - expectedRight);

    left.uncertainty = Math.max(50, left.uncertainty - 5);
    right.uncertainty = Math.max(50, right.uncertainty - 5);
  }

  return states;
}

export function computeRankings(
  participantIds: string[],
  comparisons: Comparison[]
): RatingSnapshot[] {
  const states = computeRatings(participantIds, comparisons);

  const sorted = Array.from(states.entries())
    .sort(([, a], [, b]) => b.rating - a.rating);

  return sorted.map(([itemId, state], index) => ({
    itemId,
    rank: index + 1,
    rating: Math.round(state.rating),
    uncertainty: Math.round(state.uncertainty),
    confidence: computeBaselineConfidence(state),
    wins: state.wins,
    losses: state.losses,
    draws: state.draws,
    skips: state.skips,
    matches: state.matches,
  }));
}

function computeBaselineConfidence(state: EloState): number {
  if (state.matches === 0) return 0;

  const matchFactor = Math.min((state.matches / 3) * 45, 45);
  const uncertaintyFactor = Math.min(
    ((INITIAL_UNCERTAINTY - state.uncertainty) / (INITIAL_UNCERTAINTY - 50)) * 35,
    35
  );
  const decisionSignal = state.wins !== state.losses ? 20 : 12;

  return Math.round(matchFactor + uncertaintyFactor + decisionSignal);
}
