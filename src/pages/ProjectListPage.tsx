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
import { Plus, FileUp, FileDown, Trash2, FolderOpen, AlertTriangle, Database } from "lucide-react";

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
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-medium text-md-on-surface" style={{ fontFamily: "'Google Sans', sans-serif" }}>项目列表</h1>
          <p className="text-sm text-md-on-surface-variant mt-1">管理您的成对比较项目</p>
        </div>
        <div className="flex gap-2">
          <button onClick={handleImport} className="flex items-center gap-2 px-4 py-2.5 rounded-2xl text-sm font-medium text-md-on-tertiary-container bg-md-tertiary-container hover:brightness-110 transition-all duration-200">
            <FileUp size={18} /> 导入
          </button>
          <button onClick={() => setShowForm(true)} className="flex items-center gap-2 px-4 py-2.5 rounded-2xl text-sm font-medium text-md-on-primary bg-md-primary hover:shadow-md hover:brightness-110 transition-all duration-200">
            <Plus size={18} /> 新建项目
          </button>
        </div>
      </div>

      {showForm && (
        <div className="bg-md-surface-container-high rounded-3xl p-6 space-y-4 animate-slide-up shadow-sm">
          <h2 className="text-lg font-medium text-md-on-surface">创建项目</h2>
          <div>
            <label className="block text-xs font-medium text-md-on-surface-variant mb-1.5">项目名称</label>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="输入项目名称"
              className="w-full px-4 py-2.5 bg-md-surface-container-highest border border-md-outline-variant rounded-2xl text-sm text-md-on-surface placeholder:text-md-outline focus:outline-none focus:border-md-primary transition-colors" autoFocus />
          </div>
          <div>
            <label className="block text-xs font-medium text-md-on-surface-variant mb-1.5">项目描述（可选）</label>
            <input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="简短描述项目目的"
              className="w-full px-4 py-2.5 bg-md-surface-container-highest border border-md-outline-variant rounded-2xl text-sm text-md-on-surface placeholder:text-md-outline focus:outline-none focus:border-md-primary transition-colors" />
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
            <button onClick={() => setShowForm(false)} className="px-5 py-2.5 rounded-2xl text-sm font-medium text-md-primary hover:bg-md-primary-container/20 transition-colors">取消</button>
            <button onClick={handleCreate} disabled={!name.trim()} className="px-5 py-2.5 rounded-2xl text-sm font-medium text-md-on-primary bg-md-primary hover:shadow-md hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed transition-all">创建项目</button>
          </div>
        </div>
      )}

      {projects.length === 0 ? (
        <div className="text-center py-24 bg-md-surface-container-low rounded-3xl">
          <FolderOpen size={56} className="mx-auto text-md-outline mb-4" />
          <p className="text-md-on-surface-variant text-base mb-1">暂无项目</p>
          <p className="text-md-outline text-sm mb-6">创建新项目或加载示例项目开始体验</p>
          <div className="flex justify-center gap-3">
            <button onClick={() => setShowForm(true)} className="px-5 py-2.5 rounded-2xl text-sm font-medium text-md-on-primary bg-md-primary hover:shadow-md transition-all">创建项目</button>
            <button onClick={handleSeedDemo} disabled={seeding} className="px-5 py-2.5 rounded-2xl text-sm font-medium text-md-on-secondary-container bg-md-secondary-container hover:brightness-110 transition-all flex items-center gap-2 disabled:opacity-50">
              <Database size={18} /> {seeding ? "创建中..." : "加载示例项目"}
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {projects.map((project) => (
            <button key={project.id} onClick={() => navigate({ route: "project-overview", projectId: project.id })}
              className="w-full text-left bg-md-surface-container-low hover:bg-md-surface-container-high rounded-3xl p-5 transition-all duration-200 border border-transparent hover:border-md-outline-variant">
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 mb-1">
                    <div className="w-10 h-10 rounded-2xl bg-md-primary-container flex items-center justify-center shrink-0">
                      <span className="text-md-on-primary-container text-sm font-bold">{project.name[0]}</span>
                    </div>
                    <h3 className="font-medium text-md-on-surface truncate">{project.name}</h3>
                  </div>
                  {project.description && <p className="text-xs text-md-on-surface-variant mt-1 ml-[52px] truncate">{project.description}</p>}
                  <div className="flex gap-3 mt-2 ml-[52px] text-xs">
                    <span className="px-2 py-0.5 bg-md-secondary-container text-md-on-secondary-container rounded-full font-medium">{project.itemType === "image" ? "图片" : "文本"}</span>
                    <span className="text-md-outline">创建于 {formatDate(project.createdAt)}</span>
                    {!project.lastExportedAt && <span className="flex items-center gap-1 text-md-warning"><AlertTriangle size={12} />未备份</span>}
                  </div>
                </div>
                <div className="flex gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                  <button onClick={() => handleExport(project.id)} className="w-9 h-9 flex items-center justify-center rounded-full text-md-on-surface-variant hover:bg-md-surface-container-highest transition-colors" title="导出"><FileDown size={18} /></button>
                  <button onClick={() => setDeleteTarget(project.id)} className="w-9 h-9 flex items-center justify-center rounded-full text-md-on-surface-variant hover:bg-md-error-container hover:text-md-on-error-container transition-colors" title="删除"><Trash2 size={18} /></button>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      {deleteTarget && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 animate-fade-in">
          <div className="bg-md-surface-container-high rounded-3xl p-6 max-w-sm w-full mx-4 space-y-5 shadow-lg">
            <h3 className="text-lg font-medium text-md-on-surface">确认删除？</h3>
            <p className="text-sm text-md-on-surface-variant">此操作将永久删除该项目及其所有关联数据（数据集、比赛、报告），无法撤销。</p>
            <div className="flex gap-2 justify-end">
              <button onClick={() => setDeleteTarget(null)} className="px-5 py-2.5 rounded-2xl text-sm font-medium text-md-primary hover:bg-md-primary-container/20 transition-colors">取消</button>
              <button onClick={() => handleDelete(deleteTarget)} className="px-5 py-2.5 rounded-2xl text-sm font-medium text-md-on-error bg-md-error hover:brightness-110 transition-all">删除</button>
            </div>
          </div>
        </div>
      )}
      <input ref={fileInputRef} type="file" accept=".zip" onChange={handleFileChange} className="hidden" />
    </div>
  );
}
