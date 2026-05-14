import { useCallback, useEffect, useMemo, useState } from "react";
import { Archive, CalendarDays, CheckCircle2, Star } from "lucide-react";
import { useNavigation } from "../stores/navigationStore";
import { getProject, getAllProjects } from "../db/repositories/projectRepository";
import { getItemsByProject } from "../db/repositories/itemRepository";
import { getDecisionBrief } from "../db/repositories/decisionRepository";
import {
  createDecisionJournalEntry,
  getDecisionJournalEntries,
  updateDecisionJournalReview,
} from "../db/repositories/journalRepository";
import type { DatasetItem } from "../types/item";
import type { DecisionBrief, DecisionJournalEntry, JournalStatus } from "../types/decision";
import type { Project } from "../types/project";
import { formatDate } from "../utils/date";

const statusLabels: Record<JournalStatus, string> = {
  decided: "已决定",
  deferred: "暂缓",
  abandoned: "放弃",
  reopened: "重开",
};

export function DecisionJournalPage() {
  const { page } = useNavigation();
  const projectId = page.route === "decision-journal" ? page.projectId : undefined;
  const [project, setProject] = useState<Project | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [brief, setBrief] = useState<DecisionBrief | undefined>();
  const [items, setItems] = useState<DatasetItem[]>([]);
  const [entries, setEntries] = useState<DecisionJournalEntry[]>([]);
  const [selectedItemIds, setSelectedItemIds] = useState<string[]>([]);
  const [finalReason, setFinalReason] = useState("");
  const [status, setStatus] = useState<JournalStatus>("decided");
  const [reviewAt, setReviewAt] = useState("");

  const load = useCallback(async () => {
    const [allProjects, loadedEntries] = await Promise.all([
      getAllProjects(),
      getDecisionJournalEntries(projectId),
    ]);
    setProjects(allProjects);
    setEntries(loadedEntries);
    if (projectId) {
      const [loadedProject, loadedBrief, loadedItems] = await Promise.all([
        getProject(projectId),
        getDecisionBrief(projectId),
        getItemsByProject(projectId),
      ]);
      setProject(loadedProject || null);
      setBrief(loadedBrief);
      setItems(loadedItems);
    }
  }, [projectId]);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  const projectName = useMemo(() => {
    const map = new Map(projects.map((candidate) => [candidate.id, candidate.name]));
    return (id: string) => map.get(id) || id;
  }, [projects]);

  const itemName = useMemo(() => {
    const map = new Map(items.map((item) => [item.id, item.name]));
    return (id: string) => map.get(id) || id;
  }, [items]);

  const handleCreate = async () => {
    if (!projectId || selectedItemIds.length === 0 || !finalReason.trim()) return;
    await createDecisionJournalEntry({
      projectId,
      briefId: brief?.id,
      selectedItemIds,
      finalReason: finalReason.trim(),
      status,
      reviewAt: reviewAt || undefined,
    });
    setSelectedItemIds([]);
    setFinalReason("");
    setReviewAt("");
    await load();
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 animate-fade-in">
      <section className="hero-panel p-6 md:p-8">
        <div className="relative z-10">
          <div className="google-rail mb-5 max-w-56" />
          <span className="accent-chip">
            <Archive size={14} className="text-google-blue" />
            Decision Journal
          </span>
          <h1 className="mt-4 text-3xl font-semibold text-md-on-surface">决策日志与复盘</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-md-on-surface-variant">
            保存最终选择、理由和后续满意度。选择困难常来自缺少复盘，这里把经验沉淀成本地资产。
          </p>
        </div>
      </section>

      {projectId && project && (
        <section className="surface-card grid gap-5 p-5 lg:grid-cols-[1fr_0.8fr]">
          <div>
            <h2 className="text-lg font-semibold text-md-on-surface">保存本次决定</h2>
            <p className="mt-1 text-sm text-md-on-surface-variant">{brief?.title || project.name}</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {items.map((item) => {
                const checked = selectedItemIds.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() =>
                      setSelectedItemIds((current) =>
                        checked ? current.filter((id) => id !== item.id) : [...current, item.id]
                      )
                    }
                    className={`rounded-lg border px-3 py-2 text-left text-sm transition ${
                      checked ? "border-md-primary bg-md-primary-container/40 text-md-on-surface" : "border-md-outline-variant bg-md-surface-container-low text-md-on-surface-variant"
                    }`}
                  >
                    {item.name}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="space-y-3">
            <select value={status} onChange={(event) => setStatus(event.target.value as JournalStatus)} className="form-input">
              <option value="decided">已决定</option>
              <option value="deferred">暂缓</option>
              <option value="abandoned">放弃</option>
              <option value="reopened">重开</option>
            </select>
            <textarea
              value={finalReason}
              onChange={(event) => setFinalReason(event.target.value)}
              rows={5}
              placeholder="为什么选择它？还有哪些保留疑虑？"
              className="form-input resize-none"
            />
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-md-on-surface-variant">复盘日期（可选）</span>
              <input type="date" value={reviewAt} onChange={(event) => setReviewAt(event.target.value)} className="form-input" />
            </label>
            <button onClick={handleCreate} className="primary-action w-full disabled:opacity-40" disabled={selectedItemIds.length === 0 || !finalReason.trim()}>
              <CheckCircle2 size={16} />
              保存决定
            </button>
          </div>
        </section>
      )}

      <section className="grid gap-4 lg:grid-cols-2">
        {entries.length === 0 ? (
          <div className="surface-card p-8 text-center text-sm text-md-on-surface-variant">暂无决策日志。</div>
        ) : (
          entries.map((entry) => (
            <JournalCard key={entry.id} entry={entry} projectName={projectName(entry.projectId)} itemName={itemName} onReviewed={load} />
          ))
        )}
      </section>
    </div>
  );
}

function JournalCard({
  entry,
  projectName,
  itemName,
  onReviewed,
}: {
  entry: DecisionJournalEntry;
  projectName: string;
  itemName: (id: string) => string;
  onReviewed: () => Promise<void>;
}) {
  const [score, setScore] = useState(entry.satisfactionScore || 0);
  const [note, setNote] = useState(entry.reviewNote || "");

  const handleReview = async () => {
    await updateDecisionJournalReview(entry.id, {
      satisfactionScore: score || undefined,
      reviewNote: note.trim() || undefined,
    });
    await onReviewed();
  };

  return (
    <article className="surface-card p-5">
      <div className="mb-4 flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-md-on-surface-variant">{projectName}</p>
          <h2 className="mt-1 text-lg font-semibold text-md-on-surface">{entry.selectedItemIds.map(itemName).join(", ")}</h2>
        </div>
        <span className="accent-chip">{statusLabels[entry.status]}</span>
      </div>
      <p className="text-sm leading-6 text-md-on-surface-variant">{entry.finalReason}</p>
      <div className="mt-4 flex flex-wrap gap-2 text-xs text-md-outline">
        <span className="inline-flex items-center gap-1"><CalendarDays size={13} />{formatDate(entry.decidedAt)}</span>
        {entry.reviewAt && <span>复盘 {formatDate(entry.reviewAt)}</span>}
      </div>
      <div className="mt-5 border-t border-md-outline-variant pt-4">
        <div className="mb-3 flex items-center gap-2">
          <Star size={15} className="text-google-yellow" />
          <span className="text-xs font-semibold text-md-on-surface">满意度复盘</span>
        </div>
        <div className="grid gap-3 sm:grid-cols-[120px_1fr_auto]">
          <select value={score} onChange={(event) => setScore(Number(event.target.value))} className="form-input">
            <option value={0}>未评分</option>
            <option value={1}>1 分</option>
            <option value={2}>2 分</option>
            <option value={3}>3 分</option>
            <option value={4}>4 分</option>
            <option value={5}>5 分</option>
          </select>
          <input value={note} onChange={(event) => setNote(event.target.value)} placeholder="实际体验、后悔点、学到什么" className="form-input" />
          <button onClick={handleReview} className="secondary-action">保存复盘</button>
        </div>
      </div>
    </article>
  );
}
