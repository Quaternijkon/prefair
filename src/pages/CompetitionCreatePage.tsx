import { useEffect, useState } from "react";
import { useNavigation } from "../stores/navigationStore";
import { getProject } from "../db/repositories/projectRepository";
import { getItemsByProject } from "../db/repositories/itemRepository";
import { createCompetition } from "../db/repositories/competitionRepository";
import { getOptionReviewStateMap } from "../db/repositories/decisionRepository";
import type { Project } from "../types/project";
import type { DatasetItem } from "../types/item";
import type { CompetitionMode, ParticipantSnapshot } from "../types/competition";
import {
  competitionModeOptions,
  formatComparisonEstimate,
  getCompetitionModePreset,
  type CompetitionModeOption,
} from "../logic/competition/modePresets";

const dimensionPresets = ["整体最佳", "最具创意", "最适合封面", "最有冲击力", "最实用", "最优雅", "最有趣", "最佳设计"];

const accentClasses: Record<CompetitionModeOption["accent"], string> = {
  blue: "border-google-blue/45 bg-md-primary-container/40",
  red: "border-google-red/45 bg-md-error-container/40",
  yellow: "border-google-yellow/45 bg-md-tertiary-container/40",
  green: "border-google-green/45 bg-md-secondary-container/40",
};

export function CompetitionCreatePage() {
  const { page, navigate } = useNavigation();
  const projectId = page.route === "competition-create" ? page.projectId : "";
  const [project, setProject] = useState<Project | null>(null);
  const [items, setItems] = useState<DatasetItem[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [dimension, setDimension] = useState(dimensionPresets[0]);
  const [customDimension, setCustomDimension] = useState("");
  const [useCustomDimension, setUseCustomDimension] = useState(false);
  const [mode, setMode] = useState<CompetitionMode>("smart_sampling");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [maxComparisons, setMaxComparisons] = useState(12);
  const [targetTopK, setTargetTopK] = useState(3);
  const [sessionSize, setSessionSize] = useState(12);
  const [allowDraw, setAllowDraw] = useState(true);
  const [allowBothBad, setAllowBothBad] = useState(true);
  const [blindMode, setBlindMode] = useState(false);

  useEffect(() => {
    if (!projectId) return;
    (async () => {
      const p = await getProject(projectId);
      setProject(p || null);
      const allItems = await getItemsByProject(projectId);
      setItems(allItems);
      const reviewStates = await getOptionReviewStateMap(projectId);
      const shortlisted = allItems.filter((item) => {
        const stage = reviewStates.get(item.id)?.stage || "inbox";
        return stage === "keep" || stage === "maybe" || stage === "finalist" || stage === "winner";
      });
      setSelectedIds(new Set((shortlisted.length >= 2 ? shortlisted : allItems).map((i) => i.id)));
      const preset = getCompetitionModePreset("smart_sampling", allItems.length);
      setMode("smart_sampling");
      setMaxComparisons(preset.maxComparisons);
      setTargetTopK(preset.targetTopK);
      setSessionSize(preset.sessionSize);
      setAllowDraw(preset.allowDraw);
      setAllowBothBad(preset.allowBothBad);
    })();
  }, [projectId]);

  const participantCount = selectedIds.size || items.length || 2;
  const selectedModeOption = competitionModeOptions.find((option) => option.value === mode) || competitionModeOptions[0];
  const selectedPreset = getCompetitionModePreset(mode, participantCount);
  const comparisonOptions = buildNumberOptions([selectedPreset.maxComparisons, 12, 20, 30, 50, 80, 120, 200, 0]);
  const topKOptions = buildNumberOptions([selectedPreset.targetTopK, 1, 3, 5, 8, 10, 20, 0]).filter((value) => value === 0 || value <= participantCount);
  const sessionOptions = buildNumberOptions([selectedPreset.sessionSize, 8, 12, 16, 20, 30, 50, 0]);
  const selectClass = "w-full rounded-lg border border-md-outline-variant bg-md-surface-container px-4 py-3 text-sm text-md-on-surface outline-none transition focus:border-md-primary focus:ring-4 focus:ring-md-primary/10 appearance-none";

  function applyModePreset(nextMode: CompetitionMode, nextParticipantCount = participantCount) {
    const preset = getCompetitionModePreset(nextMode, nextParticipantCount);
    setMode(nextMode);
    setMaxComparisons(preset.maxComparisons);
    setTargetTopK(preset.targetTopK);
    setSessionSize(preset.sessionSize);
    setAllowDraw(preset.allowDraw);
    setAllowBothBad(preset.allowBothBad);
  }

  const toggleItem = (id: string) => setSelectedIds((prev) => {
    const next = new Set(prev);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    return next;
  });

  const handleCreate = async () => {
    const resolvedDimension = useCustomDimension && customDimension.trim()
      ? customDimension.trim()
      : dimension;
    if (!projectId || selectedIds.size < 2 || !name.trim()) return;

    const participantIds = Array.from(selectedIds);
    const selectedItems = items.filter((i) => selectedIds.has(i.id));
    const snapshot: ParticipantSnapshot[] = selectedItems.map((item) => ({
      itemId: item.id,
      name: item.name,
      type: item.type,
      tags: item.tags,
      source: item.source,
      assetId: item.assetId,
      content: item.content,
    }));
    const comp = await createCompetition({
      projectId,
      name: name.trim(),
      description: description.trim() || undefined,
      mode,
      dimension: resolvedDimension,
      participantItemIds: participantIds,
      participantSnapshot: snapshot,
      settings: {
        targetTopK: targetTopK > 0 ? targetTopK : undefined,
        maxComparisons: maxComparisons > 0 ? maxComparisons : undefined,
        allowDraw,
        allowBothBad,
        blindMode,
        sessionSize: sessionSize > 0 ? sessionSize : selectedPreset.sessionSize,
      },
    });
    navigate({ route: "competition-play", projectId, competitionId: comp.id });
  };

  if (!project) return <p className="text-md-on-surface-variant">加载中...</p>;

  return (
    <div className="mx-auto max-w-5xl space-y-6 animate-fade-in">
      <div className="hero-panel p-6">
        <div className="relative z-10">
          <span className="accent-chip mb-3">New competition</span>
          <h1 className="text-3xl font-semibold text-md-on-surface">创建比赛</h1>
          <p className="mt-2 text-sm text-md-on-surface-variant">{project.name} · 先选择比赛模式，再设置评价维度和参赛范围。</p>
        </div>
      </div>

      <section className="surface-card space-y-4 p-5">
        <div className="google-rail" />
        <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
          <div>
            <h2 className="text-base font-semibold text-md-on-surface">模式选择</h2>
            <p className="mt-1 text-sm text-md-on-surface-variant">用图表判断比赛节奏：越偏完整，比较次数越多。</p>
          </div>
          <span className="accent-chip">{formatComparisonEstimate(mode, participantCount)}</span>
        </div>
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-5">
          {competitionModeOptions.map((option) => {
            const selected = option.value === mode;
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={selected}
                onClick={() => applyModePreset(option.value)}
                className={`flex min-h-52 flex-col justify-between rounded-lg border p-4 text-left transition hover:-translate-y-0.5 hover:border-md-primary ${
                  selected ? accentClasses[option.accent] : "border-md-outline-variant bg-md-surface-container-low"
                }`}
              >
                <ModeChart visual={option.visual} selected={selected} />
                <div className="mt-4">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-md-on-surface">{option.label}</span>
                    <span className="rounded-full bg-md-surface-container-high px-2 py-0.5 text-[10px] font-semibold text-md-on-surface-variant">{option.shortLabel}</span>
                  </div>
                  <p className="text-xs font-semibold text-md-on-surface">{option.summary}</p>
                  <p className="mt-1 text-xs leading-5 text-md-on-surface-variant">{option.detail}</p>
                  <p className="mt-3 text-[11px] font-semibold text-md-outline">{formatComparisonEstimate(option.value, participantCount)}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <div className="surface-card space-y-4 p-5">
        <div>
          <label className="block text-xs font-medium text-md-on-surface-variant mb-1.5">比赛名称</label>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="例如：最佳Logo评选"
            className="w-full rounded-lg border border-md-outline-variant bg-md-surface-container px-4 py-3 text-sm text-md-on-surface placeholder:text-md-outline outline-none transition focus:border-md-primary focus:ring-4 focus:ring-md-primary/10" autoFocus />
        </div>
        <div>
          <label className="block text-xs font-medium text-md-on-surface-variant mb-1.5">比赛描述（可选）</label>
          <input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="比赛目的和说明"
            className="w-full rounded-lg border border-md-outline-variant bg-md-surface-container px-4 py-3 text-sm text-md-on-surface placeholder:text-md-outline outline-none transition focus:border-md-primary focus:ring-4 focus:ring-md-primary/10" />
        </div>
        <div className="rounded-lg border border-md-outline-variant bg-md-surface-container-low p-4">
          <p className="text-sm font-semibold text-md-on-surface">{selectedModeOption.label}</p>
          <p className="mt-1 text-xs leading-5 text-md-on-surface-variant">{selectedModeOption.detail}</p>
        </div>
        <div>
          <label className="block text-xs font-medium text-md-on-surface-variant mb-1.5">评价维度</label>
          {useCustomDimension ? (
            <div className="flex gap-2">
              <input value={customDimension} onChange={(e) => setCustomDimension(e.target.value)} placeholder="输入自定义评价维度"
                className="flex-1 rounded-lg border border-md-outline-variant bg-md-surface-container px-4 py-3 text-sm text-md-on-surface placeholder:text-md-outline outline-none transition focus:border-md-primary focus:ring-4 focus:ring-md-primary/10" autoFocus />
              <button onClick={() => setUseCustomDimension(false)} className="secondary-action">预设</button>
            </div>
          ) : (
            <div className="flex gap-2">
              <select value={dimension} onChange={(e) => setDimension(e.target.value)} className={`flex-1 ${selectClass}`}>
                {dimensionPresets.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
              <button onClick={() => { setUseCustomDimension(true); setCustomDimension(""); }} className="secondary-action">自定义</button>
            </div>
          )}
        </div>
      </div>

      <div className="surface-card space-y-4 p-5">
        <h3 className="font-medium text-md-on-surface">参赛选手</h3>
        <p className="text-sm text-md-on-surface-variant">已选择 {selectedIds.size}/{items.length} 项</p>
        <div className="flex gap-2">
          <button onClick={() => setSelectedIds(new Set(items.map((i) => i.id)))} className="secondary-action min-h-8 px-3 text-xs">全选</button>
          <button onClick={() => setSelectedIds(new Set())} className="secondary-action min-h-8 px-3 text-xs">取消全选</button>
        </div>
        <div className="max-h-48 overflow-auto space-y-1">
          {items.map((item) => (
            <label key={item.id} className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-md-surface-container-high cursor-pointer text-sm">
              <input type="checkbox" checked={selectedIds.has(item.id)} onChange={() => toggleItem(item.id)} className="accent-md-primary w-4 h-4" />
              <span className="text-md-on-surface truncate flex-1">{item.name}</span>
              <span className="text-xs text-md-outline">{item.type === "image" ? "图片" : "文本"}</span>
            </label>
          ))}
        </div>
      </div>

      <div className="surface-card space-y-4 p-5">
        <h3 className="font-medium text-md-on-surface">比赛设置</h3>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div>
            <label className="block text-xs font-medium text-md-on-surface-variant mb-1.5">最大比较次数</label>
            <select value={maxComparisons} onChange={(e) => setMaxComparisons(Number(e.target.value))} className={selectClass}>
              {comparisonOptions.map((value) => <option key={value} value={value}>{value === 0 ? "不限" : `${value} 次`}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-md-on-surface-variant mb-1.5">目标 Top K</label>
            <select value={targetTopK} onChange={(e) => setTargetTopK(Number(e.target.value))} className={selectClass}>
              {topKOptions.map((value) => <option key={value} value={value}>{value === 0 ? "全部" : `Top ${value}`}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-md-on-surface-variant mb-1.5">每轮比较次数</label>
            <select value={sessionSize} onChange={(e) => setSessionSize(Number(e.target.value))} className={selectClass}>
              {sessionOptions.map((value) => <option key={value} value={value}>{value === 0 ? "不限" : `${value} 次`}</option>)}
            </select>
          </div>
        </div>
        <div className="space-y-2.5 pt-3 border-t border-md-outline-variant">
          <label className="flex items-center gap-3 text-sm text-md-on-surface">
            <input type="checkbox" checked={allowDraw} onChange={(e) => setAllowDraw(e.target.checked)} className="accent-md-primary w-4 h-4" /> 允许平局
          </label>
          <label className="flex items-center gap-3 text-sm text-md-on-surface">
            <input type="checkbox" checked={allowBothBad} onChange={(e) => setAllowBothBad(e.target.checked)} className="accent-md-primary w-4 h-4" /> 允许"都不好"
          </label>
          <label className="flex items-center gap-3 text-sm text-md-on-surface">
            <input type="checkbox" checked={blindMode} onChange={(e) => setBlindMode(e.target.checked)} className="accent-md-primary w-4 h-4" /> 盲测模式（隐藏名称、标签、来源信息）
          </label>
        </div>
      </div>

      <button onClick={handleCreate} disabled={selectedIds.size < 2 || !name.trim()}
        className="primary-action w-full disabled:opacity-40">
        {selectedIds.size < 2 ? "至少选择 2 名参赛选手" : "创建比赛并开始对战"}
      </button>
    </div>
  );
}

function ModeChart({ visual, selected }: { visual: CompetitionModeOption["visual"]; selected: boolean }) {
  const tone = selected ? "bg-md-primary text-md-on-primary" : "bg-md-surface-container-high text-md-on-surface-variant";

  if (visual === "podium") {
    return (
      <div className="flex h-20 items-end justify-center gap-2 rounded-lg border border-md-outline-variant bg-md-surface-container-low p-3" aria-hidden="true">
        <span className={`flex h-8 w-8 items-center justify-center rounded-t-md text-xs font-bold ${tone}`}>2</span>
        <span className={`flex h-14 w-9 items-center justify-center rounded-t-md text-sm font-bold ${tone}`}>1</span>
        <span className={`flex h-6 w-8 items-center justify-center rounded-t-md text-xs font-bold ${tone}`}>3</span>
      </div>
    );
  }

  if (visual === "matrix") {
    return (
      <div className="grid h-20 grid-cols-4 gap-1 rounded-lg border border-md-outline-variant bg-md-surface-container-low p-3" aria-hidden="true">
        {Array.from({ length: 16 }, (_, index) => (
          <span key={index} className={`rounded-sm ${index % 5 === 0 ? "bg-md-outline-variant" : selected ? "bg-google-red/70" : "bg-md-surface-container-high"}`} />
        ))}
      </div>
    );
  }

  if (visual === "ladder") {
    return (
      <div className="flex h-20 flex-col justify-between rounded-lg border border-md-outline-variant bg-md-surface-container-low p-3" aria-hidden="true">
        {[0, 1, 2].map((row) => (
          <div key={row} className="flex items-center gap-2">
            <span className={`h-3 w-10 rounded-full ${selected ? "bg-google-green" : "bg-md-surface-container-high"}`} />
            <span className="h-px flex-1 bg-md-outline-variant" />
            <span className={`h-3 w-10 rounded-full ${selected ? "bg-google-green/70" : "bg-md-surface-container-high"}`} />
          </div>
        ))}
      </div>
    );
  }

  if (visual === "bars") {
    return (
      <div className="flex h-20 items-end gap-2 rounded-lg border border-md-outline-variant bg-md-surface-container-low p-3" aria-hidden="true">
        {[36, 48, 30, 60, 42].map((height, index) => (
          <span key={index} className={`flex-1 rounded-t-sm ${selected ? "bg-google-blue" : "bg-md-surface-container-high"}`} style={{ height }} />
        ))}
      </div>
    );
  }

  return (
    <div className="relative h-20 rounded-lg border border-md-outline-variant bg-md-surface-container-low p-3" aria-hidden="true">
      <span className={`absolute left-4 top-4 h-4 w-4 rounded-full ${selected ? "bg-google-blue" : "bg-md-surface-container-high"}`} />
      <span className={`absolute right-5 top-6 h-4 w-4 rounded-full ${selected ? "bg-google-green" : "bg-md-surface-container-high"}`} />
      <span className={`absolute bottom-4 left-1/2 h-4 w-4 -translate-x-1/2 rounded-full ${selected ? "bg-google-yellow" : "bg-md-surface-container-high"}`} />
      <span className="absolute left-8 right-9 top-8 h-px rotate-6 bg-md-outline-variant" />
      <span className="absolute bottom-8 left-9 right-10 h-px -rotate-12 bg-md-outline-variant" />
    </div>
  );
}

function buildNumberOptions(values: number[]): number[] {
  return Array.from(new Set(values)).sort((a, b) => {
    if (a === 0) return 1;
    if (b === 0) return -1;
    return a - b;
  });
}
