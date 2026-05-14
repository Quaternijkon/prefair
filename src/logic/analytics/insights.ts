import type { RatingSnapshot, ReportInsight } from "../../types/report";
import type { Comparison } from "../../types/comparison";
import type { Competition } from "../../types/competition";

export function generateInsights(
  rankings: RatingSnapshot[],
  _comparisons: Comparison[],
  competition: Competition
): ReportInsight[] {
  const insights: ReportInsight[] = [];

  if (rankings.length === 0) return insights;

  const first = rankings[0];
  const avgRating = rankings.reduce((s, r) => s + r.rating, 0) / rankings.length;
  const ratingStd = Math.sqrt(
    rankings.reduce((s, r) => s + Math.pow(r.rating - avgRating, 2), 0) / rankings.length
  );

  if (
    first.confidence >= 80 &&
    first.wins >= first.losses * 3 &&
    first.rank === 1
  ) {
    const name = findItemName(first.itemId, competition);
    const winRate = first.matches > 0 ? Math.round((first.wins / first.matches) * 100) : 0;
    insights.push({
      type: "stable_winner",
      title: `稳定冠军: ${name}`,
      description: `${name} 以 ${first.rating} 分的绝对优势排名第一，可信度 ${first.confidence}%，胜率 ${winRate}%。该选手表现稳定，在任何维度下都是最可靠的冠军候选人。`,
      itemIds: [first.itemId],
    });
  }

  const lowConfItems = rankings.filter((r) => r.confidence < 35);
  if (lowConfItems.length > 0) {
    const names = lowConfItems.slice(0, 5).map((r) => findItemName(r.itemId, competition)).join("、");
    insights.push({
      type: "low_confidence",
      title: `需要更多样本 (${lowConfItems.length} 项)`,
      description: `${names} 等 ${lowConfItems.length} 项暂时缺少足够胜负信号。若这些项目影响最终选择，可以追加少量比较；若只关注冠军或 Top K，可直接使用当前结果。`,
      itemIds: lowConfItems.map((r) => r.itemId),
    });
  }

  const controversialItems = rankings.filter((r) => {
    if (r.confidence < 45 && r.rank <= Math.ceil(rankings.length * 0.3)) {
      return true;
    }
    if (r.wins > 0 && r.losses > 0 && r.wins > r.losses * 0.4 && r.losses > r.wins * 0.4) {
      return true;
    }
    return false;
  });

  if (controversialItems.length > 0) {
    const names = controversialItems.slice(0, 3).map((r) => findItemName(r.itemId, competition)).join("、");
    insights.push({
      type: "controversial_item",
      title: `争议项目 (${controversialItems.length} 项)`,
      description: `${names} 等 ${controversialItems.length} 项表现不一，既有击败强手的记录也有输给弱手的情况。这种表现波动较大，可能因评价维度或个人偏好差异导致，建议追加比较。`,
      itemIds: controversialItems.slice(0, 3).map((r) => r.itemId),
    });
  }

  const darkHorses = rankings.filter((r) => {
    if (r.matches < 5) return false;
    const winRate = r.wins / Math.max(r.matches, 1);
    if (winRate > 0.6 && r.rating < avgRating) return true;
    return false;
  });

  if (darkHorses.length > 0) {
    const names = darkHorses.slice(0, 3).map((r) => findItemName(r.itemId, competition)).join("、");
    insights.push({
      type: "dark_horse",
      title: `黑马候选人 (${darkHorses.length} 项)`,
      description: `${names} 等 ${darkHorses.length} 项的胜率远超其评分预期。这些"黑马"可能被评分系统低估，也可能在特定类型对手面前表现突出。强烈建议继续比较以确认其实力。`,
      itemIds: darkHorses.map((r) => r.itemId),
    });
  }

  const eliminationIndex = Math.ceil(rankings.length * 0.8);
  const eliminationCandidates = rankings.slice(eliminationIndex).filter(
    (r) => r.confidence >= 40 && r.losses > r.wins
  );

  if (eliminationCandidates.length > 0) {
    const names = eliminationCandidates.slice(0, 5).map((r) => findItemName(r.itemId, competition)).join("、");
    insights.push({
      type: "elimination_candidate",
      title: `淘汰候选 (${eliminationCandidates.length} 项)`,
      description: `排名后 20% 中，${names} 等 ${eliminationCandidates.length} 项表现一致较差且可信度较高。如需缩减名单，可优先考虑移除这些项目。`,
      itemIds: eliminationCandidates.map((r) => r.itemId),
    });
  }

  const tagMap = new Map<string, string[]>();
  for (const snapshot of competition.participantSnapshot) {
    for (const tag of snapshot.tags) {
      if (!tagMap.has(tag)) tagMap.set(tag, []);
      tagMap.get(tag)!.push(snapshot.itemId);
    }
  }

  if (tagMap.size > 0) {
    const significantTags: string[] = [];
    for (const [tag, itemIds] of tagMap.entries()) {
      const taggedRatings = rankings.filter((r) => itemIds.includes(r.itemId));
      if (taggedRatings.length < 2) continue;
      const tagAvgRating = taggedRatings.reduce((s, r) => s + r.rating, 0) / taggedRatings.length;
      if (Math.abs(tagAvgRating - avgRating) > ratingStd * 0.5) {
        significantTags.push(tag);
      }
    }

    if (significantTags.length > 0) {
      insights.push({
        type: "tag_pattern",
        title: `标签偏好模式`,
        description: `标签 "${significantTags.join("、")}" 的评分与整体均值存在显著差异。这可能反映出对特定类别项目的整体偏好。建议关注不同标签的评分趋势以发现深层次偏好规律。`,
        itemIds: [],
      });
    }
  }

  if (rankings.length >= 3) {
    const top3Avg = rankings.slice(0, 3).reduce((s, r) => s + r.rating, 0) / 3;
    const bottom3Avg = rankings.slice(-3).reduce((s, r) => s + r.rating, 0) / 3;
    const spread = top3Avg - bottom3Avg;

    if (spread > 200) {
      insights.push({
        type: "tag_pattern",
        title: "评分跨度分析",
        description: `Top 3 与 Bottom 3 的平均评分差距达 ${Math.round(spread)} 分，表明选择分歧很大。这种大跨度可能是真实质量差异的体现，也可能意味着评选标准需要进一步明确。`,
        itemIds: [],
      });
    } else if (spread < 50 && rankings.length > 5) {
      insights.push({
        type: "tag_pattern",
        title: "评分集中度高",
        description: `Top 3 与 Bottom 3 的评分差距仅 ${Math.round(spread)} 分，说明各项目表现接近，竞争非常激烈。可能需要更多比较来拉开差距或说明项目整体质量较均衡。`,
        itemIds: [],
      });
    }
  }

  return insights;
}

function findItemName(itemId: string, competition: Competition): string {
  const p = competition.participantSnapshot.find((s) => s.itemId === itemId);
  return p?.name || itemId.slice(0, 8);
}
