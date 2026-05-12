export interface RatingSnapshot {
  itemId: string;
  rank: number;
  rating: number;
  uncertainty: number;
  confidence: number;
  wins: number;
  losses: number;
  draws: number;
  skips: number;
  matches: number;
}

export interface ReportInsight {
  type:
    | "stable_winner"
    | "controversial_item"
    | "dark_horse"
    | "low_confidence"
    | "elimination_candidate"
    | "tag_pattern";
  title: string;
  description: string;
  itemIds?: string[];
}

export interface CompetitionReport {
  id: string;
  projectId: string;
  competitionId: string;
  generatedAt: string;

  summary: {
    participantCount: number;
    comparisonCount: number;
    durationMinutes?: number;
    averageDecisionSeconds?: number;
    topKStability?: number;
  };

  rankings: RatingSnapshot[];

  insights: ReportInsight[];

  chartData: {
    scoreDistribution: Array<{ bucket: string; count: number }>;
    winLoss: Array<{ itemId: string; wins: number; losses: number; draws: number }>;
    confidence: Array<{ itemId: string; rank: number; confidence: number }>;
  };
}
