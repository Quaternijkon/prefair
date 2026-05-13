import { useEffect, useState } from "react";
import { useNavigation } from "../stores/navigationStore";
import { getProject } from "../db/repositories/projectRepository";
import { getItemsByProject } from "../db/repositories/itemRepository";
import { createCompetition } from "../db/repositories/competitionRepository";
import type { Project } from "../types/project";
import type { DatasetItem } from "../types/item";
import type { CompetitionMode, ParticipantSnapshot } from "../types/competition";

const modeOptions: { value: CompetitionMode; label: string; desc: string; implemented: boolean }[] = [
  { value: "elo_ladder", label: "Elo 积分排位赛", desc: "每次比较两个候选项，通过 Elo 积分系统动态更新排名。适合中等规模排序。", implemented: true },
  { value: "smart_sampling", label: "智能采样赛", desc: "更严格的主动采样策略，优先比较信息量最大的配对。", implemented: false },
  { value: "single_elimination", label: "单淘汰赛", desc: "两两对决，输者淘汰，快速筛选出最强选手。", implemented: false },
  { value: "round_robin", label: "循环赛", desc: "每对选手之间都进行一次比赛，适合小样本全面比较。", implemented: false },
  { value: "swiss", label: "瑞士轮", desc: "每轮根据当前战绩匹配相近对手，适合中等样本快速排序。", implemented: false },
];

const dimensionPresets = ["整体最佳", "最具创意", "最适合封面", "最有冲击力", "最实用", "最优雅", "最有趣", "最佳设计"];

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
  const [mode, setMode] = useState<CompetitionMode>("elo_ladder");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [maxComparisons, setMaxComparisons] = useState(200);
  const [targetTopK, setTargetTopK] = useState(10);
  const [sessionSize, setSessionSize] = useState(20);
  const [allowDraw, setAllowDraw] = useState(true);
  const [allowBothBad, setAllowBothBad] = useState(true);
  const [blindMode, setBlindMode] = useState(false);

  useEffect(() => {
    if (!projectId) return;
    (async () => {
      const p = await getProject(projectId); setProject(p || null);
      const allItems = await getItemsByProject(projectId); setItems(allItems); setSelectedIds(new Set(allItems.map((i) => i.id)));
    })();
  }, [projectId]);

  const toggleItem = (id: string) => setSelectedIds((prev) => {
    const next = new Set(prev);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    return next;
  });

  const handleCreate = async () => {
    const selectedMode = modeOptions.find((option) => option.value === mode);
    if (!projectId || selectedIds.size < 2 || !name.trim() || !selectedMode?.implemented) return;
    const participantIds = Array.from(selectedIds);
    const selectedItems = items.filter((i) => selectedIds.has(i.id));
    const snapshot: ParticipantSnapshot[] = selectedItems.map((item) => ({
      itemId: item.id, name: item.name, type: item.type, tags: item.tags, source: item.source, assetId: item.assetId, content: item.content,
    }));
    const comp = await createCompetition({
      projectId, name: name.trim(), description: description.trim() || undefined, mode,
      dimension: useCustomDimension ? customDimension.trim() : dimension,
      participantItemIds: participantIds, participantSnapshot: snapshot,
      settings: { targetTopK: targetTopK > 0 ? targetTopK : undefined, maxComparisons: maxComparisons > 0 ? maxComparisons : undefined, allowDraw, allowBothBad, blindMode, sessionSize: sessionSize > 0 ? sessionSize : 20 },
    });
    navigate({ route: "competition-play", projectId, competitionId: comp.id });
  };

  if (!project) return <p className="text-md-on-surface-variant">加载中...</p>;

  const selectedModeOption = modeOptions.find((option) => option.value === mode);
  const selectClass = "w-full px-4 py-2.5 bg-md-surface-container-highest border border-md-outline-variant rounded-2xl text-sm text-md-on-surface focus:outline-none focus:border-md-primary transition-colors appearance-none";

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-medium text-md-on-surface" style={{ fontFamily: "'Google Sans', sans-serif" }}>创建比赛</h1>
        <p className="text-sm text-md-on-surface-variant mt-1">{project.name}</p>
      </div>

      <div className="space-y-4 bg-md-surface-container-low rounded-3xl p-5">
        <div>
          <label className="block text-xs font-medium text-md-on-surface-variant mb-1.5">比赛名称</label>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="例如：最佳Logo评选"
            className="w-full px-4 py-2.5 bg-md-surface-container-highest border border-md-outline-variant rounded-2xl text-sm text-md-on-surface placeholder:text-md-outline focus:outline-none focus:border-md-primary transition-colors" autoFocus />
        </div>
        <div>
          <label className="block text-xs font-medium text-md-on-surface-variant mb-1.5">比赛描述（可选）</label>
          <input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="比赛目的和说明"
            className="w-full px-4 py-2.5 bg-md-surface-container-highest border border-md-outline-variant rounded-2xl text-sm text-md-on-surface placeholder:text-md-outline focus:outline-none focus:border-md-primary transition-colors" />
        </div>
        <div>
          <label className="block text-xs font-medium text-md-on-surface-variant mb-1.5">比赛模式</label>
          <select value={mode} onChange={(e) => setMode(e.target.value as CompetitionMode)} className={selectClass}>
            {modeOptions.map((opt) => (
              <option key={opt.value} value={opt.value} disabled={!opt.implemented}>
                {opt.implemented ? opt.label : `${opt.label}（增强阶段可用）`}
              </option>
            ))}
          </select>
          <p className="text-xs text-md-outline mt-1.5 pl-1">{selectedModeOption?.desc}</p>
        </div>
        <div>
          <label className="block text-xs font-medium text-md-on-surface-variant mb-1.5">评价维度</label>
          {useCustomDimension ? (
            <div className="flex gap-2">
              <input value={customDimension} onChange={(e) => setCustomDimension(e.target.value)} placeholder="输入自定义评价维度"
                className="flex-1 px-4 py-2.5 bg-md-surface-container-highest border border-md-outline-variant rounded-2xl text-sm text-md-on-surface placeholder:text-md-outline focus:outline-none focus:border-md-primary transition-colors" autoFocus />
              <button onClick={() => setUseCustomDimension(false)} className="px-4 py-2.5 rounded-2xl text-sm font-medium text-md-primary hover:bg-md-primary-container/20 transition-colors">预设</button>
            </div>
          ) : (
            <div className="flex gap-2">
              <select value={dimension} onChange={(e) => setDimension(e.target.value)} className={`flex-1 ${selectClass}`}>
                {dimensionPresets.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
              <button onClick={() => { setUseCustomDimension(true); setCustomDimension(""); }} className="px-4 py-2.5 rounded-2xl text-sm font-medium text-md-primary hover:bg-md-primary-container/20 transition-colors">自定义</button>
            </div>
          )}
        </div>
      </div>

      <div className="space-y-4 bg-md-surface-container-low rounded-3xl p-5">
        <h3 className="font-medium text-md-on-surface">参赛选手</h3>
        <p className="text-sm text-md-on-surface-variant">已选择 {selectedIds.size}/{items.length} 项</p>
        <div className="flex gap-2">
          <button onClick={() => setSelectedIds(new Set(items.map((i) => i.id)))} className="px-3 py-1.5 rounded-full text-xs font-medium text-md-on-secondary-container bg-md-secondary-container hover:brightness-110 transition-colors">全选</button>
          <button onClick={() => setSelectedIds(new Set())} className="px-3 py-1.5 rounded-full text-xs font-medium text-md-on-surface-variant hover:bg-md-surface-container-highest transition-colors">取消全选</button>
        </div>
        <div className="max-h-48 overflow-auto space-y-1">
          {items.map((item) => (
            <label key={item.id} className="flex items-center gap-3 px-3 py-2 rounded-2xl hover:bg-md-surface-container-highest cursor-pointer text-sm">
              <input type="checkbox" checked={selectedIds.has(item.id)} onChange={() => toggleItem(item.id)} className="accent-md-primary w-4 h-4" />
              <span className="text-md-on-surface truncate flex-1">{item.name}</span>
              <span className="text-xs text-md-outline">{item.type === "image" ? "图片" : "文本"}</span>
            </label>
          ))}
        </div>
      </div>

      <div className="space-y-4 bg-md-surface-container-low rounded-3xl p-5">
        <h3 className="font-medium text-md-on-surface">比赛设置</h3>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-md-on-surface-variant mb-1.5">最大比较次数</label>
            <select value={maxComparisons} onChange={(e) => setMaxComparisons(Number(e.target.value))} className={selectClass}>
              <option value={50}>50 次</option><option value={100}>100 次</option><option value={200}>200 次</option><option value={500}>500 次</option><option value={0}>不限</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-md-on-surface-variant mb-1.5">目标 Top K</label>
            <select value={targetTopK} onChange={(e) => setTargetTopK(Number(e.target.value))} className={selectClass}>
              <option value={3}>Top 3</option><option value={5}>Top 5</option><option value={10}>Top 10</option><option value={20}>Top 20</option><option value={0}>全部</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-md-on-surface-variant mb-1.5">每轮比较次数</label>
            <select value={sessionSize} onChange={(e) => setSessionSize(Number(e.target.value))} className={selectClass}>
              <option value={10}>10 次</option><option value={20}>20 次</option><option value={50}>50 次</option><option value={100}>100 次</option><option value={0}>不限</option>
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
        className="w-full py-3 rounded-2xl text-sm font-medium text-md-on-primary bg-md-primary hover:shadow-md hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-200">
        {selectedIds.size < 2 ? "至少选择 2 名参赛选手" : "创建比赛并开始对战"}
      </button>
    </div>
  );
}
