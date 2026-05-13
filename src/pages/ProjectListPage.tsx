import { useEffect, useState, useRef } from "react";
import { useProjectStore } from "../stores/projectStore";
import { useNavigation } from "../stores/navigationStore";
import { createProject, deleteProject, getProject, setProjectExportedAt } from "../db/repositories/projectRepository";
import { getItemsByProject } from "../db/repositories/itemRepository";
import { getAssetsByProject } from "../db/repositories/assetRepository";
import { getCompetitionsByProject } from "../db/repositories/competitionRepository";
import { getComparisonsByCompetition } from "../db/repositories/comparisonRepository";
import { getReportByCompetition } from "../db/repositories/reportRepository";
import { exportProject } from "../logic/export/exportProject";
import { importProject } from "../logic/export/importProject";
import { seedDemoProject } from "../logic/seed";
import type { ItemType } from "../types/project";
import { formatDate } from "../utils/date";
import { Plus, FileUp, FileDown, Trash2, FolderOpen, AlertTriangle, Database, Sparkles, GitCompareArrows, ShieldCheck } from "lucide-react";

export function ProjectListPage() {
  const { projects, loadProjects, addProject, removeProject } = useProjectStore();
  const { navigate } = useNavigation();
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [itemType, setItemType] = useState<ItemType>("image");
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [seeding, setSeeding] = useState(false);

  useEffect(() => { loadProjects(); }, [loadProjects]);

  const handleCreate = async () => {
    if (!name.trim()) return;
    const project = await createProject({ name: name.trim(), description: description.trim() || undefined, itemType });
    addProject(project);
    setName(""); setDescription(""); setShowForm(false);
  };

  const handleDelete = async (id: string) => { await deleteProject(id); removeProject(id); setDeleteTarget(null); };
  const handleImport = async () => fileInputRef.current?.click();

  const handleExport = async (projectId: string) => {
    try {
      const project = await getProject(projectId);
      if (!project) return;
      const items = await getItemsByProject(projectId);
      const assets = await getAssetsByProject(projectId);
      const competitions = await getCompetitionsByProject(projectId);
      const allComparisons = []; const allReports = [];
      for (const comp of competitions) {
        allComparisons.push(...await getComparisonsByCompetition(comp.id));
        const rep = await getReportByCompetition(comp.id);
        if (rep) allReports.push(rep);
      }
      await exportProject({ project, items, assets, competitions, comparisons: allComparisons, reports: allReports });
      await setProjectExportedAt(projectId);
    } catch (err) { alert(`导出失败: ${err}`); }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try { const { project } = await importProject(file); addProject(project); } catch (err) { alert(`导入失败: ${err}`); }
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSeedDemo = async () => {
    setSeeding(true);
    try { const project = await seedDemoProject(); addProject(project); } catch (err) { alert(`创建示例失败: ${err}`); }
    setSeeding(false);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 animate-fade-in">
      <div className="hero-panel p-6 md:p-8">
        <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-md-outline-variant bg-md-surface-container-low px-3 py-1.5 text-xs font-semibold text-md-on-surface-variant">
              <Sparkles size={14} className="text-google-blue" />
              Google-color decision workspace
            </div>
            <h1 className="text-4xl font-semibold text-md-on-surface md:text-5xl">Pairwise Studio</h1>
            <p className="mt-3 max-w-xl text-base leading-7 text-md-on-surface-variant">
              像 ChatGPT 一样安静专注，像 Google 一样清爽可信。导入候选项，用成对比较快速得到可解释的排序和报告。
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button onClick={handleImport} className="secondary-action">
              <FileUp size={18} /> 导入项目
            </button>
            <button onClick={() => setShowForm(true)} className="primary-action">
              <Plus size={18} /> 新建项目
            </button>
          </div>
        </div>
        <div className="relative z-10 mt-7 grid gap-3 md:grid-cols-3">
          <div className="surface-card p-4">
            <GitCompareArrows size={18} className="mb-2 text-google-blue" />
            <p className="text-sm font-semibold text-md-on-surface">Pairwise</p>
            <p className="text-xs text-md-on-surface-variant">降低复杂选择的认知负担</p>
          </div>
          <div className="surface-card p-4">
            <Database size={18} className="mb-2 text-google-green" />
            <p className="text-sm font-semibold text-md-on-surface">Local-first</p>
            <p className="text-xs text-md-on-surface-variant">IndexedDB 本地保存，导入导出可控</p>
          </div>
          <div className="surface-card p-4">
            <ShieldCheck size={18} className="mb-2 text-google-yellow" />
            <p className="text-sm font-semibold text-md-on-surface">Explainable</p>
            <p className="text-xs text-md-on-surface-variant">排名、可信度和洞察一起交付</p>
          </div>
        </div>
      </div>

      {showForm && (
        <div className="surface-card animate-slide-up space-y-4 p-6">
          <div>
            <h2 className="text-xl font-semibold text-md-on-surface">创建项目</h2>
            <p className="text-sm text-md-on-surface-variant">先选择候选项类型，之后同一项目内保持同类比较。</p>
          </div>
          <div className="google-rail" />
          <div>
            <label className="block text-xs font-medium text-md-on-surface-variant mb-1.5">项目名称</label>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="输入项目名称"
              className="w-full rounded-lg border border-md-outline-variant bg-md-surface-container px-4 py-3 text-sm text-md-on-surface placeholder:text-md-outline outline-none transition focus:border-md-primary focus:ring-4 focus:ring-md-primary/10" autoFocus />
          </div>
          <div>
            <label className="block text-xs font-medium text-md-on-surface-variant mb-1.5">项目描述（可选）</label>
            <input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="简短描述项目目的"
              className="w-full rounded-lg border border-md-outline-variant bg-md-surface-container px-4 py-3 text-sm text-md-on-surface placeholder:text-md-outline outline-none transition focus:border-md-primary focus:ring-4 focus:ring-md-primary/10" />
          </div>
          <div className="flex gap-4">
            <label className="flex items-center gap-2 text-sm text-md-on-surface cursor-pointer">
              <input type="radio" name="mdType" value="image" checked={itemType === "image"} onChange={() => setItemType("image")} className="accent-md-primary w-4 h-4" /> 图片项目
            </label>
            <label className="flex items-center gap-2 text-sm text-md-on-surface cursor-pointer">
              <input type="radio" name="mdType" value="text" checked={itemType === "text"} onChange={() => setItemType("text")} className="accent-md-primary w-4 h-4" /> 文本项目
            </label>
          </div>
          <div className="flex gap-2 justify-end pt-2">
            <button onClick={() => setShowForm(false)} className="secondary-action">取消</button>
            <button onClick={handleCreate} disabled={!name.trim()} className="primary-action disabled:opacity-40">创建项目</button>
          </div>
        </div>
      )}

      {projects.length === 0 ? (
        <div className="surface-card py-20 text-center">
          <FolderOpen size={56} className="mx-auto mb-4 text-md-outline" />
          <p className="text-lg font-semibold text-md-on-surface">暂无项目</p>
          <p className="mx-auto mt-2 max-w-md text-sm text-md-on-surface-variant">创建一个图片或文本项目，或者加载示例项目先体验完整流程。</p>
          <div className="flex justify-center gap-3">
            <button onClick={() => setShowForm(true)} className="primary-action">创建项目</button>
            <button onClick={handleSeedDemo} disabled={seeding} className="secondary-action disabled:opacity-50">
              <Database size={18} /> {seeding ? "创建中..." : "加载示例项目"}
            </button>
          </div>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {projects.map((project) => (
            <button key={project.id} onClick={() => navigate({ route: "project-overview", projectId: project.id })}
              className="surface-card surface-card-hover w-full p-5 text-left">
              <div className="google-rail mb-4" />
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 mb-1">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-md-primary-container shadow-sm">
                      <span className="text-md-on-primary-container text-sm font-bold">{project.name[0]}</span>
                    </div>
                    <h3 className="truncate text-lg font-semibold text-md-on-surface">{project.name}</h3>
                  </div>
                  {project.description && <p className="text-xs text-md-on-surface-variant mt-1 ml-[52px] truncate">{project.description}</p>}
                  <div className="flex gap-3 mt-2 ml-[52px] text-xs">
                    <span className="accent-chip">{project.itemType === "image" ? "图片" : "文本"}</span>
                    <span className="text-md-outline">创建于 {formatDate(project.createdAt)}</span>
                    {!project.lastExportedAt && <span className="flex items-center gap-1 text-md-warning"><AlertTriangle size={12} />未备份</span>}
                  </div>
                </div>
                <div className="flex gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                  <button onClick={() => handleExport(project.id)} className="chrome-icon-button" title="导出"><FileDown size={18} /></button>
                  <button onClick={() => setDeleteTarget(project.id)} className="chrome-icon-button hover:text-md-error" title="删除"><Trash2 size={18} /></button>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      {deleteTarget && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 animate-fade-in">
          <div className="surface-card mx-4 w-full max-w-sm space-y-5 p-6">
            <h3 className="text-lg font-medium text-md-on-surface">确认删除？</h3>
            <p className="text-sm text-md-on-surface-variant">此操作将永久删除该项目及其所有关联数据（数据集、比赛、报告），无法撤销。</p>
            <div className="flex gap-2 justify-end">
              <button onClick={() => setDeleteTarget(null)} className="secondary-action">取消</button>
              <button onClick={() => handleDelete(deleteTarget)} className="danger-action">删除</button>
            </div>
          </div>
        </div>
      )}
      <input ref={fileInputRef} type="file" accept=".zip" onChange={handleFileChange} className="hidden" />
    </div>
  );
}
