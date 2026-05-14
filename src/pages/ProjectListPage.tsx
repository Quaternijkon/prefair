import { useEffect, useRef, useState, type ChangeEvent } from "react";
import {
  AlertTriangle,
  Archive,
  BookTemplate,
  Database,
  FileDown,
  FileUp,
  FolderOpen,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useNavigation } from "../stores/navigationStore";
import { useProjectStore } from "../stores/projectStore";
import { deleteProject } from "../db/repositories/projectRepository";
import { getDecisionBrief } from "../db/repositories/decisionRepository";
import { importProject } from "../logic/export/importProject";
import { exportProjectById } from "../logic/backup/collectProjectExportData";
import { seedDemoProject } from "../logic/seed";
import type { DecisionBrief } from "../types/decision";
import { formatDate } from "../utils/date";

export function ProjectListPage() {
  const { projects, loadProjects, addProject, removeProject } = useProjectStore();
  const { navigate } = useNavigation();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [briefs, setBriefs] = useState<Map<string, DecisionBrief>>(new Map());
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [seeding, setSeeding] = useState(false);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  useEffect(() => {
    let cancelled = false;
    const loadBriefs = async () => {
      const pairs = await Promise.all(projects.map(async (project) => [project.id, await getDecisionBrief(project.id)] as const));
      if (!cancelled) setBriefs(new Map(pairs.filter(([, brief]) => brief).map(([id, brief]) => [id, brief!])));
    };
    loadBriefs();
    return () => {
      cancelled = true;
    };
  }, [projects]);

  const handleImport = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const { project } = await importProject(file);
      addProject(project);
    } catch (error) {
      alert(`导入失败: ${error}`);
    }
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleExport = async (projectId: string) => {
    try {
      await exportProjectById(projectId);
    } catch (error) {
      alert(`导出失败: ${error}`);
    }
  };

  const handleDelete = async (projectId: string) => {
    await deleteProject(projectId);
    removeProject(projectId);
    setDeleteTarget(null);
  };

  const handleSeedDemo = async () => {
    setSeeding(true);
    try {
      const project = await seedDemoProject();
      addProject(project);
    } catch (error) {
      alert(`创建示例失败: ${error}`);
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 animate-fade-in">
      <section className="hero-panel p-6 md:p-8">
        <div className="relative z-10 grid gap-6 lg:grid-cols-[1fr_0.85fr] lg:items-end">
          <div>
            <div className="google-rail mb-5 max-w-64" />
            <span className="accent-chip">
              <Sparkles size={14} className="text-google-blue" />
              Local-first choice workspace
            </span>
            <h1 className="mt-4 text-4xl font-semibold text-md-on-surface md:text-5xl">Pairwise Studio</h1>
            <p className="mt-4 max-w-2xl text-base leading-7 text-md-on-surface-variant">
              从模板定义决策，收集候选项，初筛短名单，用成对比较和标准权重得到可解释的选择。
            </p>
          </div>
          <div className="surface-card p-4">
            <div className="grid gap-2 sm:grid-cols-2">
              <button onClick={() => navigate({ route: "decision-setup" })} className="primary-action">
                <Plus size={18} />
                新建决策
              </button>
              <button onClick={() => navigate({ route: "template-library" })} className="secondary-action">
                <BookTemplate size={18} />
                模板库
              </button>
              <button onClick={() => fileInputRef.current?.click()} className="secondary-action">
                <FileUp size={18} />
                导入
              </button>
              <button onClick={() => navigate({ route: "backup-center" })} className="secondary-action">
                <Database size={18} />
                数据中心
              </button>
            </div>
          </div>
        </div>
      </section>

      {projects.length === 0 ? (
        <section className="surface-card py-20 text-center">
          <FolderOpen size={56} className="mx-auto mb-4 text-md-outline" />
          <p className="text-lg font-semibold text-md-on-surface">暂无决策</p>
          <p className="mx-auto mt-2 max-w-md text-sm text-md-on-surface-variant">从模板创建一个决策，或者加载示例数据体验完整流程。</p>
          <div className="mt-5 flex justify-center gap-3">
            <button onClick={() => navigate({ route: "decision-setup" })} className="primary-action">新建决策</button>
            <button onClick={handleSeedDemo} disabled={seeding} className="secondary-action disabled:opacity-50">
              <Database size={18} />
              {seeding ? "创建中..." : "加载示例"}
            </button>
          </div>
        </section>
      ) : (
        <section className="grid gap-4 lg:grid-cols-2">
          {projects.map((project) => {
            const brief = briefs.get(project.id);
            return (
              <article key={project.id} className="surface-card surface-card-hover p-5">
                <div className="google-rail mb-4" />
                <div className="flex items-start justify-between gap-4">
                  <button
                    onClick={() => navigate({ route: "project-overview", projectId: project.id })}
                    className="min-w-0 flex-1 text-left"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-md-primary-container shadow-sm">
                        <span className="text-sm font-bold text-md-on-primary-container">{project.name[0]}</span>
                      </div>
                      <div className="min-w-0">
                        <h2 className="truncate text-lg font-semibold text-md-on-surface">{brief?.title || project.name}</h2>
                        <p className="truncate text-xs text-md-on-surface-variant">{project.description || brief?.background || "未填写背景"}</p>
                      </div>
                    </div>
                    <div className="mt-4 flex flex-wrap gap-2 text-xs">
                      <span className="accent-chip">{brief?.decisionType || project.itemType}</span>
                      <span className="accent-chip">{brief?.stakes || "medium"}</span>
                      <span className="accent-chip">创建于 {formatDate(project.createdAt)}</span>
                      {!project.lastExportedAt && (
                        <span className="accent-chip text-md-warning">
                          <AlertTriangle size={12} />
                          未备份
                        </span>
                      )}
                    </div>
                  </button>
                  <div className="flex shrink-0 gap-1">
                    <button onClick={() => handleExport(project.id)} className="chrome-icon-button" title="导出">
                      <FileDown size={17} />
                    </button>
                    <button onClick={() => setDeleteTarget(project.id)} className="chrome-icon-button hover:text-md-error" title="删除">
                      <Trash2 size={17} />
                    </button>
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button onClick={() => navigate({ route: "option-board", projectId: project.id })} className="secondary-action min-h-9 px-3 text-xs">候选项</button>
                  <button onClick={() => navigate({ route: "decision-funnel", projectId: project.id })} className="secondary-action min-h-9 px-3 text-xs">漏斗</button>
                  <button onClick={() => navigate({ route: "decision-journal", projectId: project.id })} className="secondary-action min-h-9 px-3 text-xs">
                    <Archive size={14} />
                    日志
                  </button>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 animate-fade-in">
          <div className="surface-card mx-4 w-full max-w-sm space-y-5 p-6">
            <h3 className="text-lg font-semibold text-md-on-surface">确认删除？</h3>
            <p className="text-sm text-md-on-surface-variant">该决策、候选项、比较记录、报告、日志和本地附件都会被删除，无法撤销。</p>
            <div className="flex justify-end gap-2">
              <button onClick={() => setDeleteTarget(null)} className="secondary-action">取消</button>
              <button onClick={() => handleDelete(deleteTarget)} className="danger-action">删除</button>
            </div>
          </div>
        </div>
      )}

      <input ref={fileInputRef} type="file" accept=".zip" onChange={handleImport} className="hidden" />
    </div>
  );
}
