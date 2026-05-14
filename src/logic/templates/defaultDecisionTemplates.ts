import type {
  DecisionBrief,
  DecisionCriterion,
  DecisionTemplate,
  DecisionType,
} from "../../types/decision";
import { generateId } from "../../utils/id";
import { now } from "../../utils/date";

const BUILT_AT = "2026-05-15T00:00:00.000Z";

export const defaultDecisionTemplates: DecisionTemplate[] = [
  {
    id: "purchase",
    name: "Purchase decision",
    category: "purchase",
    description: "Pick one product or service with cost, risk, and long-term value in view.",
    defaultMode: "smart_sampling",
    defaultOutcome: "single",
    defaultStakes: "medium",
    recommendedItemType: "text",
    criteria: [
      { name: "Price", description: "The full cost is acceptable for the value received.", weight: 4 },
      { name: "Quality", description: "The option is durable, reliable, and well made.", weight: 5 },
      { name: "Long-term value", description: "It will still feel useful after the initial excitement fades.", weight: 5 },
      { name: "Ease of use", description: "It fits naturally into daily life with little friction.", weight: 3 },
      { name: "Risk", description: "Return, warranty, compatibility, and regret risk are manageable.", weight: 4 },
    ],
    itemFieldHints: ["price", "source", "pros", "cons", "doubts"],
    reportSections: ["recommendation", "tradeoffs", "minimum_next_step"],
    builtIn: true,
    createdAt: BUILT_AT,
    updatedAt: BUILT_AT,
  },
  {
    id: "creative",
    name: "Creative selection",
    category: "creative",
    description: "Choose a design, title, image, concept, or generated asset.",
    defaultMode: "smart_sampling",
    defaultOutcome: "ranked_list",
    defaultStakes: "medium",
    recommendedItemType: "image",
    criteria: [
      { name: "Visual pull", description: "The option attracts attention immediately.", weight: 5 },
      { name: "Clarity", description: "The intended message is easy to understand.", weight: 4 },
      { name: "Brand fit", description: "It feels consistent with the desired identity.", weight: 4 },
      { name: "Execution feasibility", description: "It can be finished, shipped, or reused without heavy risk.", weight: 3 },
      { name: "Distinctiveness", description: "It avoids looking generic beside alternatives.", weight: 4 },
    ],
    itemFieldHints: ["style", "audience", "source", "pros", "risks"],
    reportSections: ["recommendation", "visual_patterns", "uncertainty"],
    builtIn: true,
    createdAt: BUILT_AT,
    updatedAt: BUILT_AT,
  },
  {
    id: "travel",
    name: "Travel destination",
    category: "travel",
    description: "Narrow destinations, hotels, restaurants, or routes.",
    defaultMode: "swiss",
    defaultOutcome: "top_k",
    defaultStakes: "medium",
    recommendedItemType: "text",
    criteria: [
      { name: "Cost", description: "The total trip cost is realistic.", weight: 4 },
      { name: "Convenience", description: "Transport, timing, and logistics are manageable.", weight: 4 },
      { name: "Novelty", description: "It offers enough freshness to be worth the effort.", weight: 3 },
      { name: "Comfort", description: "The option is comfortable for the people involved.", weight: 4 },
      { name: "Companion fit", description: "It matches the preferences of people traveling together.", weight: 3 },
    ],
    itemFieldHints: ["budget", "distance", "season", "must-see", "concerns"],
    reportSections: ["top_k", "constraints", "fallbacks"],
    builtIn: true,
    createdAt: BUILT_AT,
    updatedAt: BUILT_AT,
  },
  {
    id: "career",
    name: "Career opportunity",
    category: "career",
    description: "Compare jobs, roles, learning paths, or project directions.",
    defaultMode: "smart_sampling",
    defaultOutcome: "single",
    defaultStakes: "high",
    recommendedItemType: "text",
    criteria: [
      { name: "Growth", description: "The option improves future capabilities or options.", weight: 5 },
      { name: "Income", description: "Compensation and financial upside fit the goal.", weight: 4 },
      { name: "Team", description: "People, management, and culture look healthy.", weight: 4 },
      { name: "Stability", description: "The downside risk is acceptable.", weight: 4 },
      { name: "Interest fit", description: "The work is personally motivating.", weight: 5 },
    ],
    itemFieldHints: ["salary", "team", "growth", "risk", "gut-feel"],
    reportSections: ["recommendation", "risk_review", "counterfactual"],
    builtIn: true,
    createdAt: BUILT_AT,
    updatedAt: BUILT_AT,
  },
  {
    id: "lifestyle",
    name: "Restaurant or activity",
    category: "lifestyle",
    description: "Pick a place, plan, activity, or low-stakes daily choice.",
    defaultMode: "single_elimination",
    defaultOutcome: "single",
    defaultStakes: "low",
    recommendedItemType: "text",
    criteria: [
      { name: "Distance", description: "It is easy enough to reach.", weight: 3 },
      { name: "Budget", description: "The cost fits the occasion.", weight: 3 },
      { name: "Atmosphere", description: "The mood matches what you want.", weight: 4 },
      { name: "Taste or experience", description: "It is likely to be enjoyable.", weight: 5 },
      { name: "Group fit", description: "It works for the people joining.", weight: 4 },
    ],
    itemFieldHints: ["location", "price", "vibe", "reservation", "who likes it"],
    reportSections: ["quick_pick", "backup", "why_not_others"],
    builtIn: true,
    createdAt: BUILT_AT,
    updatedAt: BUILT_AT,
  },
  {
    id: "general",
    name: "General Top K funnel",
    category: "general",
    description: "Start from messy options, triage, shortlist, compare, and commit.",
    defaultMode: "smart_sampling",
    defaultOutcome: "top_k",
    defaultStakes: "medium",
    recommendedItemType: "text",
    criteria: [
      { name: "Fit", description: "It matches the decision goal.", weight: 5 },
      { name: "Value", description: "The payoff is worth the cost.", weight: 4 },
      { name: "Feasibility", description: "It can be realistically chosen or executed.", weight: 4 },
      { name: "Risk", description: "Downside and uncertainty are acceptable.", weight: 3 },
      { name: "Preference", description: "It feels personally compelling.", weight: 4 },
    ],
    itemFieldHints: ["source", "pros", "cons", "unknowns", "notes"],
    reportSections: ["recommendation", "uncertainty", "next_step"],
    builtIn: true,
    createdAt: BUILT_AT,
    updatedAt: BUILT_AT,
  },
];

export function getDefaultDecisionTemplate(templateId: string | undefined): DecisionTemplate {
  return (
    defaultDecisionTemplates.find((template) => template.id === templateId) ||
    defaultDecisionTemplates.find((template) => template.id === "general") ||
    defaultDecisionTemplates[0]
  );
}

export function createDecisionDraftFromTemplate(
  templateId: string | undefined,
  projectId: string,
  title?: string
): { template: DecisionTemplate; brief: DecisionBrief; criteria: DecisionCriterion[] } {
  const template = getDefaultDecisionTemplate(templateId);
  const timestamp = now();
  const briefId = generateId();
  const brief: DecisionBrief = {
    id: briefId,
    projectId,
    title: title?.trim() || template.name,
    decisionType: template.category as DecisionType,
    background: "",
    desiredOutcome: template.defaultOutcome,
    stakes: template.defaultStakes,
    constraints: [],
    dealbreakers: [],
    templateId: template.id,
    createdAt: timestamp,
    updatedAt: timestamp,
  };

  const criteria = template.criteria.map((criterion, index): DecisionCriterion => ({
    id: generateId(),
    projectId,
    briefId,
    name: criterion.name,
    description: criterion.description,
    weight: criterion.weight,
    isDealbreaker: Boolean(criterion.isDealbreaker),
    order: index,
    createdAt: timestamp,
    updatedAt: timestamp,
  }));

  return { template, brief, criteria };
}
