import { useEffect, useState } from "react";
import { BookTemplate, Play, Sparkles } from "lucide-react";
import { useNavigation } from "../stores/navigationStore";
import { getDecisionTemplates } from "../db/repositories/decisionRepository";
import type { DecisionTemplate } from "../types/decision";

export function TemplateLibraryPage() {
  const { navigate } = useNavigation();
  const [templates, setTemplates] = useState<DecisionTemplate[]>([]);

  useEffect(() => {
    getDecisionTemplates().then(setTemplates);
  }, []);

  return (
    <div className="mx-auto max-w-7xl space-y-6 animate-fade-in">
      <section className="hero-panel p-6 md:p-8">
        <div className="relative z-10">
          <div className="google-rail mb-5 max-w-56" />
          <span className="accent-chip">
            <BookTemplate size={14} className="text-google-blue" />
            Template Library
          </span>
          <h1 className="mt-4 text-3xl font-semibold text-md-on-surface md:text-4xl">决策模板库</h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-md-on-surface-variant">
            内置模板全部离线可用，用来快速生成 Brief、默认标准和推荐比较模式。
          </p>
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {templates.map((template) => (
          <article key={template.id} className="surface-card p-5">
            <div className="google-rail mb-4" />
            <div className="mb-4 flex items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold text-md-on-surface">{template.name}</h2>
                <p className="mt-2 text-sm leading-6 text-md-on-surface-variant">{template.description}</p>
              </div>
              <Sparkles size={18} className="shrink-0 text-google-yellow" />
            </div>
            <div className="mb-4 flex flex-wrap gap-1.5">
              <span className="accent-chip">{template.defaultMode}</span>
              <span className="accent-chip">{template.defaultOutcome}</span>
              <span className="accent-chip">{template.defaultStakes}</span>
            </div>
            <div className="space-y-2">
              {template.criteria.map((criterion) => (
                <div key={criterion.name} className="rounded-lg bg-md-surface-container-high px-3 py-2">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-xs font-semibold text-md-on-surface">{criterion.name}</p>
                    <span className="text-[11px] text-md-outline">权重 {criterion.weight}</span>
                  </div>
                  <p className="mt-1 text-[11px] leading-4 text-md-on-surface-variant">{criterion.description}</p>
                </div>
              ))}
            </div>
            <button
              onClick={() => navigate({ route: "decision-setup", templateId: template.id })}
              className="primary-action mt-5 w-full"
            >
              <Play size={16} />
              用此模板开始
            </button>
          </article>
        ))}
      </div>
    </div>
  );
}
