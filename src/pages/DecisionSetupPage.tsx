import { useMemo, useState, type ReactNode } from "react";
import {
  BriefcaseBusiness,
  Check,
  Compass,
  Palette,
  Plane,
  ShoppingBag,
  Sparkles,
  Utensils,
  type LucideIcon,
} from "lucide-react";
import { useNavigation } from "../stores/navigationStore";
import { useProjectStore } from "../stores/projectStore";
import { createProject } from "../db/repositories/projectRepository";
import {
  bulkCreateDecisionCriteria,
  createDecisionBrief,
} from "../db/repositories/decisionRepository";
import {
  createDecisionDraftFromTemplate,
  defaultDecisionTemplates,
  getDefaultDecisionTemplate,
} from "../logic/templates/defaultDecisionTemplates";
import type { DecisionStakes, DecisionTemplate, DecisionType } from "../types/decision";
import type { ItemType } from "../types/project";

const templateIcons: Record<DecisionType, LucideIcon> = {
  purchase: ShoppingBag,
  creative: Palette,
  travel: Plane,
  career: BriefcaseBusiness,
  learning: Compass,
  lifestyle: Utensils,
  general: Sparkles,
};

const stakesOptions: Array<{ value: DecisionStakes; label: string; helper: string }> = [
  { value: "low", label: "低风险", helper: "适合快速选择，减少纠结" },
  { value: "medium", label: "中风险", helper: "建议先做初筛和短名单" },
  { value: "high", label: "高风险", helper: "建议启用标准、权重和复盘" },
];

export function DecisionSetupPage() {
  const { page, navigate } = useNavigation();
  const { addProject } = useProjectStore();
  const initialTemplateId = page.route === "decision-setup" ? page.templateId : undefined;
  const [selectedTemplateId, setSelectedTemplateId] = useState(initialTemplateId || "general");
  const selectedTemplate = useMemo(
    () => getDefaultDecisionTemplate(selectedTemplateId),
    [selectedTemplateId]
  );
  const [title, setTitle] = useState("");
  const [background, setBackground] = useState("");
  const [constraints, setConstraints] = useState("");
  const [dealbreakers, setDealbreakers] = useState("");
  const [deadlineAt, setDeadlineAt] = useState("");
  const [stakes, setStakes] = useState<DecisionStakes>(selectedTemplate.defaultStakes);
  const [itemType, setItemType] = useState<ItemType>(selectedTemplate.recommendedItemType);
  const [creating, setCreating] = useState(false);

  const handleTemplateChange = (template: DecisionTemplate) => {
    setSelectedTemplateId(template.id);
    setStakes(template.defaultStakes);
    setItemType(template.recommendedItemType);
  };

  const handleCreate = async () => {
    const resolvedTitle = title.trim() || selectedTemplate.name;
    if (creating) return;
    setCreating(true);
    try {
      const project = await createProject({
        name: resolvedTitle,
        description: background.trim() || selectedTemplate.description,
        itemType,
      });
      const draft = createDecisionDraftFromTemplate(selectedTemplate.id, project.id, resolvedTitle);
      draft.brief.background = background.trim();
      draft.brief.stakes = stakes;
      draft.brief.deadlineAt = deadlineAt || undefined;
      draft.brief.constraints = splitLines(constraints);
      draft.brief.dealbreakers = splitLines(dealbreakers);
      await createDecisionBrief(draft.brief);
      await bulkCreateDecisionCriteria(draft.criteria);
      addProject(project);
      navigate({ route: "option-board", projectId: project.id });
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 animate-fade-in">
      <section className="hero-panel p-6 md:p-8">
        <div className="relative z-10 grid gap-6 lg:grid-cols-[1fr_0.9fr] lg:items-end">
          <div>
            <div className="google-rail mb-5 max-w-64" />
            <span className="accent-chip">
              <Sparkles size={14} className="text-google-blue" />
              Decision Brief
            </span>
            <h1 className="mt-4 text-3xl font-semibold text-md-on-surface md:text-4xl">从模板开始一次清晰决策</h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-md-on-surface-variant">
              先定义“我要选什么”，再收集候选项、标准和比较记录。整个流程仍然只保存在本地浏览器。
            </p>
          </div>
          <div className="surface-card p-4">
            <p className="text-xs font-semibold text-md-on-surface-variant">当前模板</p>
            <p className="mt-2 text-xl font-semibold text-md-on-surface">{selectedTemplate.name}</p>
            <p className="mt-2 text-sm leading-6 text-md-on-surface-variant">{selectedTemplate.description}</p>
          </div>
        </div>
      </section>

      <section className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {defaultDecisionTemplates.map((template) => {
          const Icon = templateIcons[template.category];
          const active = template.id === selectedTemplateId;
          return (
            <button
              key={template.id}
              type="button"
              onClick={() => handleTemplateChange(template)}
              className={`surface-card surface-card-hover p-5 text-left ${
                active ? "border-md-primary bg-md-primary-container/30" : ""
              }`}
            >
              <div className="mb-4 flex items-center justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-md-surface-container-high">
                  <Icon size={20} className="text-google-blue" />
                </div>
                {active && <Check size={18} className="text-md-primary" />}
              </div>
              <h2 className="text-base font-semibold text-md-on-surface">{template.name}</h2>
              <p className="mt-2 text-xs leading-5 text-md-on-surface-variant">{template.description}</p>
              <div className="mt-4 flex flex-wrap gap-1.5">
                {template.criteria.slice(0, 3).map((criterion) => (
                  <span key={criterion.name} className="accent-chip">{criterion.name}</span>
                ))}
              </div>
            </button>
          );
        })}
      </section>

      <section className="grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="surface-card space-y-4 p-5 md:p-6">
          <div>
            <h2 className="text-lg font-semibold text-md-on-surface">决策定义</h2>
            <p className="mt-1 text-sm text-md-on-surface-variant">这些内容会进入最终报告，帮助你回看当时为什么这么选。</p>
          </div>
          <Field label="决策标题">
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder={`例如：${selectedTemplate.name}`}
              className="form-input"
            />
          </Field>
          <Field label="背景">
            <textarea
              value={background}
              onChange={(event) => setBackground(event.target.value)}
              rows={4}
              placeholder="为什么现在要做这个决定？"
              className="form-input resize-none"
            />
          </Field>
          <div className="grid gap-3 md:grid-cols-2">
            <Field label="候选项类型">
              <select value={itemType} onChange={(event) => setItemType(event.target.value as ItemType)} className="form-input">
                <option value="text">文本 / URL / 笔记</option>
                <option value="image">图片 / 视觉稿</option>
              </select>
            </Field>
            <Field label="截止日期">
              <input value={deadlineAt} onChange={(event) => setDeadlineAt(event.target.value)} type="date" className="form-input" />
            </Field>
          </div>
        </div>

        <div className="surface-card space-y-4 p-5 md:p-6">
          <h2 className="text-lg font-semibold text-md-on-surface">边界和风险</h2>
          <div className="grid gap-2">
            {stakesOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setStakes(option.value)}
                className={`rounded-lg border px-4 py-3 text-left transition ${
                  stakes === option.value
                    ? "border-md-primary bg-md-primary-container/40"
                    : "border-md-outline-variant bg-md-surface-container-low hover:bg-md-surface-container-high"
                }`}
              >
                <p className="text-sm font-semibold text-md-on-surface">{option.label}</p>
                <p className="mt-1 text-xs text-md-on-surface-variant">{option.helper}</p>
              </button>
            ))}
          </div>
          <Field label="约束条件">
            <textarea value={constraints} onChange={(event) => setConstraints(event.target.value)} rows={3} placeholder="每行一个，例如预算、时间、必须满足项" className="form-input resize-none" />
          </Field>
          <Field label="一票否决项">
            <textarea value={dealbreakers} onChange={(event) => setDealbreakers(event.target.value)} rows={3} placeholder="每行一个，例如不能超预算、必须本周完成" className="form-input resize-none" />
          </Field>
          <button onClick={handleCreate} disabled={creating} className="primary-action w-full disabled:opacity-50">
            {creating ? "创建中..." : "创建决策并进入候选看板"}
          </button>
        </div>
      </section>
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold text-md-on-surface-variant">{label}</span>
      {children}
    </label>
  );
}

function splitLines(value: string): string[] {
  return value
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}
