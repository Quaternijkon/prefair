import { useCallback, useEffect, useState } from "react";
import { Database, Download, ShieldCheck, TriangleAlert } from "lucide-react";
import { db } from "../db/db";
import { getDecisionTemplates, seedDefaultDecisionTemplates } from "../db/repositories/decisionRepository";
import { exportAllLocalData } from "../logic/backup/backupAll";
import { runLocalHealthCheck, type LocalHealthResult } from "../logic/backup/healthCheck";
import { formatFileSize } from "../utils/file";

export function BackupCenterPage() {
  const [health, setHealth] = useState<LocalHealthResult | null>(null);
  const [exporting, setExporting] = useState(false);

  const load = useCallback(async () => {
    await seedDefaultDecisionTemplates();
    const [projects, items, assets, competitions, comparisons, reports, templates] = await Promise.all([
      db.projects.toArray(),
      db.items.toArray(),
      db.assets.toArray(),
      db.competitions.toArray(),
      db.comparisons.toArray(),
      db.reports.toArray(),
      getDecisionTemplates(),
    ]);
    setHealth(
      runLocalHealthCheck({
        projects,
        items,
        assets: assets.map((asset) => ({ ...asset, size: asset.blob.size })),
        competitions,
        comparisons,
        reports,
        templates,
        now: new Date().toISOString(),
      })
    );
  }, []);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  const handleExportAll = async () => {
    setExporting(true);
    try {
      await exportAllLocalData();
    } finally {
      setExporting(false);
    }
  };

  if (!health) return <p className="text-md-on-surface-variant">加载中...</p>;

  return (
    <div className="mx-auto max-w-6xl space-y-6 animate-fade-in">
      <section className="hero-panel p-6 md:p-8">
        <div className="relative z-10 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="google-rail mb-5 max-w-56" />
            <span className="accent-chip">
              <ShieldCheck size={14} className="text-google-green" />
              Backup & Health
            </span>
            <h1 className="mt-4 text-3xl font-semibold text-md-on-surface">本地数据中心</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-md-on-surface-variant">
              数据只在本机浏览器 IndexedDB。这里负责备份、容量感知和常见孤立数据检查。
            </p>
          </div>
          <button onClick={handleExportAll} disabled={exporting} className="primary-action disabled:opacity-50">
            <Download size={18} />
            {exporting ? "导出中..." : "一键导出全部"}
          </button>
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Metric label="项目" value={health.summary.projectCount} />
        <Metric label="候选项" value={health.summary.itemCount} />
        <Metric label="附件占用" value={formatFileSize(health.summary.assetBytes)} />
        <Metric label="模板" value={health.summary.templateCount} />
      </section>

      <section className="surface-card p-5">
        <div className="mb-4 flex items-center gap-2">
          <Database size={18} className="text-google-blue" />
          <h2 className="text-lg font-semibold text-md-on-surface">健康检查</h2>
        </div>
        {health.issues.length === 0 ? (
          <div className="rounded-lg bg-md-secondary-container p-4 text-sm text-md-on-secondary-container">
            未发现明显数据问题。仍建议定期导出备份。
          </div>
        ) : (
          <div className="grid gap-3">
            {health.issues.map((issue, index) => (
              <article key={`${issue.type}-${issue.entityId}-${index}`} className="rounded-lg border border-md-outline-variant bg-md-surface-container p-4">
                <div className="flex items-start gap-3">
                  <TriangleAlert size={18} className={issue.severity === "danger" ? "text-md-error" : "text-md-warning"} />
                  <div>
                    <p className="text-sm font-semibold text-md-on-surface">{issue.title}</p>
                    <p className="mt-1 text-xs leading-5 text-md-on-surface-variant">{issue.description}</p>
                    {issue.entityId && <p className="mt-2 text-[11px] text-md-outline">{issue.entityId}</p>}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="metric-tile">
      <p className="text-xs text-md-on-surface-variant">{label}</p>
      <p className="mt-2 text-xl font-semibold text-md-on-surface">{value}</p>
    </div>
  );
}
