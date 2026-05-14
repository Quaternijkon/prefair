import { useCallback, useEffect, useMemo, useState } from "react";
import { Plus, SlidersHorizontal, Trash2 } from "lucide-react";
import { useNavigation } from "../stores/navigationStore";
import { getProject } from "../db/repositories/projectRepository";
import {
  createDecisionCriterion,
  deleteDecisionCriterion,
  getDecisionBrief,
  getDecisionCriteria,
  updateDecisionCriterion,
} from "../db/repositories/decisionRepository";
import type { DecisionBrief, DecisionCriterion } from "../types/decision";
import type { Project } from "../types/project";

export function CriteriaLabPage() {
  const { page, navigate } = useNavigation();
  const projectId = page.route === "criteria-lab" ? page.projectId : "";
  const [project, setProject] = useState<Project | null>(null);
  const [brief, setBrief] = useState<DecisionBrief | undefined>();
  const [criteria, setCriteria] = useState<DecisionCriterion[]>([]);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (!projectId) return;
    const [loadedProject, loadedBrief, loadedCriteria] = await Promise.all([
      getProject(projectId),
      getDecisionBrief(projectId),
      getDecisionCriteria(projectId),
    ]);
    setProject(loadedProject || null);
    setBrief(loadedBrief);
    setCriteria(loadedCriteria);
  }, [projectId]);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  const totalWeight = useMemo(
    () => criteria.reduce((sum, criterion) => sum + Math.max(criterion.weight, 0), 0),
    [criteria]
  );

  const handleAdd = async () => {
    await createDecisionCriterion({
      projectId,
      briefId: brief?.id,
      name: "New criterion",
      description: "What counts as good?",
      weight: 3,
      order: criteria.length,
    });
    await load();
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await Promise.all(
        criteria.map((criterion, index) =>
          updateDecisionCriterion(criterion.id, {
            name: criterion.name,
            description: criterion.description,
            weight: criterion.weight,
            isDealbreaker: criterion.isDealbreaker,
            order: index,
          })
        )
      );
      await load();
    } finally {
      setSaving(false);
    }
  };

  const updateLocal = (id: string, data: Partial<DecisionCriterion>) => {
    setCriteria((current) =>
      current.map((criterion) => (criterion.id === id ? { ...criterion, ...data } : criterion))
    );
  };

  if (!project) return <p className="text-md-on-surface-variant">加载中...</p>;

  return (
    <div className="mx-auto max-w-6xl space-y-6 animate-fade-in">
      <section className="hero-panel p-6 md:p-8">
        <div className="relative z-10 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="google-rail mb-5 max-w-56" />
            <span className="accent-chip">
              <SlidersHorizontal size={14} className="text-google-blue" />
              Criteria Lab
            </span>
            <h1 className="mt-4 text-3xl font-semibold text-md-on-surface">标准和权重</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-md-on-surface-variant">
              把“哪个好”拆成 3-7 个可解释标准。权重会进入报告，帮助解释推荐来自哪里。
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button onClick={handleAdd} className="secondary-action">
              <Plus size={16} />
              添加标准
            </button>
            <button onClick={handleSave} disabled={saving} className="primary-action disabled:opacity-50">
              {saving ? "保存中..." : "保存标准"}
            </button>
          </div>
        </div>
      </section>

      <section className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <div className="space-y-3">
          {criteria.map((criterion, index) => (
            <article key={criterion.id} className="surface-card p-5">
              <div className="mb-4 flex items-center justify-between gap-3">
                <span className="accent-chip">#{index + 1}</span>
                <button
                  onClick={async () => {
                    await deleteDecisionCriterion(criterion.id);
                    await load();
                  }}
                  className="chrome-icon-button hover:text-md-error"
                  title="删除标准"
                >
                  <Trash2 size={16} />
                </button>
              </div>
              <div className="grid gap-4 md:grid-cols-[1fr_160px]">
                <div className="space-y-3">
                  <input
                    value={criterion.name}
                    onChange={(event) => updateLocal(criterion.id, { name: event.target.value })}
                    className="form-input"
                    placeholder="标准名称"
                  />
                  <textarea
                    value={criterion.description}
                    onChange={(event) => updateLocal(criterion.id, { description: event.target.value })}
                    className="form-input resize-none"
                    rows={3}
                    placeholder="什么算好？"
                  />
                </div>
                <div className="space-y-3">
                  <label className="block">
                    <span className="mb-2 block text-xs font-semibold text-md-on-surface-variant">权重 {criterion.weight}</span>
                    <input
                      type="range"
                      min={1}
                      max={5}
                      value={criterion.weight}
                      onChange={(event) => updateLocal(criterion.id, { weight: Number(event.target.value) })}
                      className="w-full accent-md-primary"
                    />
                  </label>
                  <label className="flex items-center gap-2 rounded-lg bg-md-surface-container-high px-3 py-2 text-xs font-semibold text-md-on-surface">
                    <input
                      type="checkbox"
                      checked={criterion.isDealbreaker}
                      onChange={(event) => updateLocal(criterion.id, { isDealbreaker: event.target.checked })}
                      className="accent-md-primary"
                    />
                    一票否决项
                  </label>
                </div>
              </div>
            </article>
          ))}
        </div>

        <aside className="surface-card h-fit p-5">
          <h2 className="text-sm font-semibold text-md-on-surface">权重预览</h2>
          <p className="mt-1 text-xs leading-5 text-md-on-surface-variant">权重总和 {totalWeight || 0}，建议保持 3-7 个标准。</p>
          <div className="mt-4 space-y-3">
            {criteria.map((criterion) => (
              <div key={criterion.id}>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="font-semibold text-md-on-surface">{criterion.name}</span>
                  <span className="text-md-outline">{totalWeight ? Math.round((criterion.weight / totalWeight) * 100) : 0}%</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-md-surface-container-high">
                  <div className="h-full rounded-full bg-md-primary" style={{ width: `${totalWeight ? (criterion.weight / totalWeight) * 100 : 0}%` }} />
                </div>
              </div>
            ))}
          </div>
          <div className="mt-5 rounded-lg border border-md-outline-variant bg-md-surface-container-low p-4">
            <p className="text-xs font-semibold text-md-on-surface">当前决策</p>
            <p className="mt-1 text-sm text-md-on-surface-variant">{brief?.title || project.name}</p>
          </div>
          <button onClick={() => navigate({ route: "decision-funnel", projectId })} className="primary-action mt-5 w-full">
            查看漏斗
          </button>
        </aside>
      </section>
    </div>
  );
}
