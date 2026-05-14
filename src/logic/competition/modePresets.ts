import type { CompetitionMode } from "../../types/competition";

export interface CompetitionModePreset {
  maxComparisons: number;
  targetTopK: number;
  sessionSize: number;
  allowDraw: boolean;
  allowBothBad: boolean;
}

export interface CompetitionModeOption {
  value: CompetitionMode;
  label: string;
  shortLabel: string;
  summary: string;
  detail: string;
  visual: "sampling" | "podium" | "ladder" | "matrix" | "bars";
  accent: "blue" | "red" | "yellow" | "green";
}

export const competitionModeOptions: CompetitionModeOption[] = [
  {
    value: "smart_sampling",
    label: "智能快排",
    shortLabel: "推荐",
    summary: "少量比较，优先稳定 Top 结果",
    detail: "系统会优先挑选最有信息量的配对，适合候选项很多、想尽快得到可用排序的场景。",
    visual: "sampling",
    accent: "blue",
  },
  {
    value: "single_elimination",
    label: "锦标赛",
    shortLabel: "最快",
    summary: "颁奖台式快速决出冠军",
    detail: "输一次即淘汰，比较次数约为参赛数减一。适合只想快速选出第一名。",
    visual: "podium",
    accent: "yellow",
  },
  {
    value: "swiss",
    label: "瑞士轮",
    shortLabel: "均衡",
    summary: "相近分段互相比较",
    detail: "每轮让表现接近的候选项相遇，比淘汰赛更稳，比循环赛更省。",
    visual: "ladder",
    accent: "green",
  },
  {
    value: "elo_ladder",
    label: "Elo 排位",
    shortLabel: "经典",
    summary: "连续对战滚动更新评分",
    detail: "适合逐步拉开评分差距，保留熟悉的 Elo 排名体验。",
    visual: "bars",
    accent: "blue",
  },
  {
    value: "round_robin",
    label: "循环赛",
    shortLabel: "完整",
    summary: "每组候选项都比较一次",
    detail: "信息最全但比较次数最多，只建议用于小规模候选集。",
    visual: "matrix",
    accent: "red",
  },
];

export function getCompetitionModePreset(
  mode: CompetitionMode,
  participantCount: number
): CompetitionModePreset {
  const count = Math.max(2, participantCount);
  const topK = Math.min(Math.max(3, Math.ceil(count * 0.25)), 8, count);
  const roundRobinComparisons = (count * (count - 1)) / 2;

  switch (mode) {
    case "single_elimination": {
      const maxComparisons = count - 1;
      return {
        maxComparisons,
        targetTopK: 1,
        sessionSize: Math.min(maxComparisons, 16),
        allowDraw: false,
        allowBothBad: false,
      };
    }
    case "round_robin":
      return {
        maxComparisons: roundRobinComparisons,
        targetTopK: Math.min(10, count),
        sessionSize: Math.min(50, roundRobinComparisons),
        allowDraw: true,
        allowBothBad: false,
      };
    case "swiss": {
      const rounds = Math.max(3, Math.ceil(Math.log2(count)) + 1);
      const maxComparisons = Math.min(Math.ceil(count / 2) * rounds, 120);
      return {
        maxComparisons,
        targetTopK: topK,
        sessionSize: Math.min(Math.ceil(count / 2), 24),
        allowDraw: true,
        allowBothBad: true,
      };
    }
    case "elo_ladder": {
      const maxComparisons = Math.min(Math.max(count * 4, 16), 120);
      return {
        maxComparisons,
        targetTopK: topK,
        sessionSize: Math.min(24, maxComparisons),
        allowDraw: true,
        allowBothBad: true,
      };
    }
    case "smart_sampling":
    default: {
      const maxComparisons = Math.min(Math.max(count * 3, 12), 90);
      return {
        maxComparisons,
        targetTopK: topK,
        sessionSize: Math.min(20, maxComparisons),
        allowDraw: true,
        allowBothBad: true,
      };
    }
  }
}

export function formatComparisonEstimate(mode: CompetitionMode, participantCount: number): string {
  const preset = getCompetitionModePreset(mode, participantCount);
  if (mode === "round_robin") return `约 ${preset.maxComparisons} 次，完整覆盖`;
  if (mode === "single_elimination") return `约 ${preset.maxComparisons} 次，最快结束`;
  return `建议 ${preset.maxComparisons} 次内完成`;
}
