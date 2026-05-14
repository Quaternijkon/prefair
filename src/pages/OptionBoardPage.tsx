import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { ExternalLink, Image, Link, Plus, RefreshCw, Sparkles, Trash2, Upload, X } from "lucide-react";
import { useNavigation } from "../stores/navigationStore";
import { db } from "../db/db";
import { getProject } from "../db/repositories/projectRepository";
import {
  createItem,
  getItemsByProject,
  softDeleteItem,
  updateItem,
} from "../db/repositories/itemRepository";
import { createAsset, getAssetByItemId } from "../db/repositories/assetRepository";
import {
  bulkSetOptionReviewStage,
  getOptionReviewStateMap,
  setOptionReviewStage,
} from "../db/repositories/decisionRepository";
import type { DatasetItem } from "../types/item";
import type { OptionStage } from "../types/decision";
import type { Project } from "../types/project";
import { formatFileSize } from "../utils/file";

const stageMeta: Record<OptionStage, { label: string; helper: string; accent: string }> = {
  inbox: { label: "Inbox", helper: "刚收集，等待判断", accent: "bg-google-blue" },
  keep: { label: "Keep", helper: "值得进入比较", accent: "bg-google-green" },
  maybe: { label: "Maybe", helper: "信息不足，先保留", accent: "bg-google-yellow" },
  drop: { label: "Drop", helper: "暂时淘汰，可恢复", accent: "bg-google-red" },
  finalist: { label: "Finalist", helper: "决赛候选", accent: "bg-md-primary" },
  winner: { label: "Winner", helper: "最终选择", accent: "bg-md-success" },
  archived: { label: "Archived", helper: "归档", accent: "bg-md-outline" },
};

const visibleStages: OptionStage[] = ["inbox", "keep", "maybe", "drop"];

export function OptionBoardPage() {
  const { page, navigate } = useNavigation();
  const projectId = page.route === "option-board" || page.route === "dataset" ? page.projectId : "";
  const [project, setProject] = useState<Project | null>(null);
  const [items, setItems] = useState<DatasetItem[]>([]);
  const [stageMap, setStageMap] = useState<Map<string, OptionStage>>(new Map());
  const [showAdd, setShowAdd] = useState(false);
  const [editingItem, setEditingItem] = useState<DatasetItem | null>(null);
  const [imageUrls, setImageUrls] = useState<Map<string, string>>(new Map());
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadBoard = useCallback(async () => {
    if (!projectId) return;
    const [loadedProject, loadedItems, reviewStates] = await Promise.all([
      getProject(projectId),
      getItemsByProject(projectId),
      getOptionReviewStateMap(projectId),
    ]);
    setProject(loadedProject || null);
    setItems(loadedItems);
    setStageMap(new Map(Array.from(reviewStates.entries()).map(([itemId, state]) => [itemId, state.stage])));
  }, [projectId]);

  useEffect(() => {
    void Promise.resolve().then(loadBoard);
  }, [loadBoard]);

  useEffect(() => {
    const urls = new Map<string, string>();
    let cancelled = false;
    const loadPreviews = async () => {
      for (const item of items) {
        if (item.type === "image" && item.assetId) {
          const asset = await getAssetByItemId(item.id);
          if (asset) urls.set(item.id, URL.createObjectURL(asset.blob));
        }
      }
      if (cancelled) {
        urls.forEach((url) => URL.revokeObjectURL(url));
        return;
      }
      setImageUrls(urls);
    };
    loadPreviews();
    return () => {
      cancelled = true;
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [items]);

  const itemsByStage = useMemo(() => {
    const groups = new Map<OptionStage, DatasetItem[]>();
    for (const stage of visibleStages) groups.set(stage, []);
    for (const item of items) {
      const stage = stageMap.get(item.id) || "inbox";
      if (!groups.has(stage)) groups.set(stage, []);
      groups.get(stage)?.push(item);
    }
    return groups;
  }, [items, stageMap]);

  const handleStage = async (itemId: string, stage: OptionStage) => {
    await setOptionReviewStage(projectId, itemId, stage);
    setStageMap((previous) => new Map(previous).set(itemId, stage));
  };

  const handleBulkShortlist = async () => {
    const inboxIds = items.filter((item) => (stageMap.get(item.id) || "inbox") === "inbox").map((item) => item.id);
    await bulkSetOptionReviewStage(projectId, inboxIds.slice(0, 12), "maybe", "快速初筛");
    await loadBoard();
  };

  const handleImageImport = async (files: FileList) => {
    if (!projectId) return;
    for (const file of Array.from(files)) {
      if (!file.type.startsWith("image/")) continue;
      const blob = new Blob([await file.arrayBuffer()], { type: file.type });
      const name = file.name.replace(/\.[^.]+$/, "");
      const item = await createItem({
        projectId,
        type: "image",
        name,
        fileName: file.name,
        fileSize: file.size,
        mimeType: file.type,
      });
      const asset = await createAsset(projectId, item.id, blob, file.type);
      await db.items.update(item.id, { assetId: asset.id });
      await setOptionReviewStage(projectId, item.id, "inbox");
    }
    await loadBoard();
    setShowAdd(false);
  };

  const handleDelete = async (id: string) => {
    await softDeleteItem(id);
    await loadBoard();
  };

  const handleSaveEdit = async () => {
    if (!editingItem) return;
    await updateItem(editingItem.id, {
      name: editingItem.name,
      content: editingItem.content,
      url: editingItem.url,
      priceNote: editingItem.priceNote,
      pros: editingItem.pros,
      cons: editingItem.cons,
      doubts: editingItem.doubts,
      tags: editingItem.tags,
    });
    setEditingItem(null);
    await loadBoard();
  };

  if (!project) return <p className="text-md-on-surface-variant">加载中...</p>;

  return (
    <div
      className="mx-auto max-w-7xl space-y-6 animate-fade-in"
      onDragOver={(event) => event.preventDefault()}
      onDrop={async (event) => {
        event.preventDefault();
        if (event.dataTransfer.files.length > 0) await handleImageImport(event.dataTransfer.files);
      }}
    >
      <section className="hero-panel p-6">
        <div className="relative z-10 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="google-rail mb-4 max-w-56" />
            <span className="accent-chip">
              <Sparkles size={14} className="text-google-blue" />
              Option Intake
            </span>
            <h1 className="mt-4 text-3xl font-semibold text-md-on-surface">候选项看板</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-md-on-surface-variant">
              先把大量候选项放入 Inbox，再快速保留、观望或淘汰。比赛默认只使用 Keep 和 Maybe。
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button onClick={handleBulkShortlist} className="secondary-action">
              <RefreshCw size={16} />
              Inbox 前 12 项转 Maybe
            </button>
            <button onClick={() => setShowAdd(true)} className="primary-action">
              <Plus size={18} />
              添加候选项
            </button>
          </div>
        </div>
      </section>

      <section className="grid gap-4 xl:grid-cols-4">
        {visibleStages.map((stage) => (
          <div key={stage} className="surface-card min-h-[420px] p-4">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className={`h-2.5 w-2.5 rounded-full ${stageMeta[stage].accent}`} />
                  <h2 className="text-sm font-semibold text-md-on-surface">{stageMeta[stage].label}</h2>
                </div>
                <p className="mt-1 text-xs text-md-on-surface-variant">{stageMeta[stage].helper}</p>
              </div>
              <span className="accent-chip">{itemsByStage.get(stage)?.length || 0}</span>
            </div>
            <div className="space-y-3">
              {(itemsByStage.get(stage) || []).map((item) => (
                <OptionCard
                  key={item.id}
                  item={item}
                  stage={stage}
                  imageUrl={imageUrls.get(item.id)}
                  onStage={handleStage}
                  onEdit={setEditingItem}
                  onDelete={handleDelete}
                />
              ))}
            </div>
          </div>
        ))}
      </section>

      <div className="sticky bottom-4 z-20 flex justify-center">
        <div className="surface-card flex flex-wrap gap-2 p-2">
          <button onClick={() => navigate({ route: "criteria-lab", projectId })} className="secondary-action">配置标准</button>
          <button onClick={() => navigate({ route: "decision-funnel", projectId })} className="secondary-action">查看漏斗</button>
          <button onClick={() => navigate({ route: "competition-create", projectId })} className="primary-action">用短名单开始比较</button>
        </div>
      </div>

      {showAdd && (
        <AddOptionDialog
          projectId={projectId}
          onClose={() => setShowAdd(false)}
          onCreated={loadBoard}
          onImageImport={handleImageImport}
          fileInputRef={fileInputRef}
        />
      )}

      {editingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 animate-fade-in">
          <div className="surface-card mx-4 max-h-[86vh] w-full max-w-lg space-y-4 overflow-auto p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-md-on-surface">编辑候选项</h3>
              <button onClick={() => setEditingItem(null)} className="chrome-icon-button"><X size={18} /></button>
            </div>
            <OptionFields item={editingItem} setItem={setEditingItem} />
            <div className="flex justify-end gap-2">
              <button onClick={() => setEditingItem(null)} className="secondary-action">取消</button>
              <button onClick={handleSaveEdit} className="primary-action">保存</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function OptionCard({
  item,
  stage,
  imageUrl,
  onStage,
  onEdit,
  onDelete,
}: {
  item: DatasetItem;
  stage: OptionStage;
  imageUrl?: string;
  onStage: (itemId: string, stage: OptionStage) => void;
  onEdit: (item: DatasetItem) => void;
  onDelete: (itemId: string) => void;
}) {
  return (
    <article className="rounded-lg border border-md-outline-variant bg-md-surface-container p-3 shadow-sm">
      {item.type === "image" ? (
        <div className="mb-3 aspect-video overflow-hidden rounded-md bg-md-surface-container-high">
          {imageUrl ? <img src={imageUrl} alt={item.name} className="h-full w-full object-cover" /> : <Image size={28} className="m-auto mt-8 text-md-outline" />}
        </div>
      ) : (
        <div className="mb-3 rounded-md bg-md-surface-container-high p-3">
          <p className="line-clamp-3 text-xs leading-5 text-md-on-surface">{item.content || item.name}</p>
        </div>
      )}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="truncate text-sm font-semibold text-md-on-surface">{item.name}</h3>
          {item.url && (
            <a href={item.url} target="_blank" rel="noreferrer" className="mt-1 inline-flex max-w-full items-center gap-1 truncate text-xs text-md-primary">
              <ExternalLink size={12} />
              {item.url}
            </a>
          )}
          {item.fileSize && <p className="mt-1 text-xs text-md-outline">{formatFileSize(item.fileSize)}</p>}
        </div>
        <button onClick={() => onDelete(item.id)} className="chrome-icon-button h-8 w-8 hover:text-md-error" title="删除">
          <Trash2 size={14} />
        </button>
      </div>
      {(item.priceNote || item.pros || item.cons || item.doubts) && (
        <div className="mt-3 space-y-1 text-[11px] leading-4 text-md-on-surface-variant">
          {item.priceNote && <p>预算: {item.priceNote}</p>}
          {item.pros && <p>优点: {item.pros}</p>}
          {item.cons && <p>缺点: {item.cons}</p>}
          {item.doubts && <p>疑虑: {item.doubts}</p>}
        </div>
      )}
      <div className="mt-3 flex flex-wrap gap-1.5">
        {visibleStages.map((targetStage) => (
          <button
            key={targetStage}
            onClick={() => onStage(item.id, targetStage)}
            className={`rounded-full px-2 py-1 text-[11px] font-semibold transition ${
              stage === targetStage
                ? "bg-md-primary text-md-on-primary"
                : "bg-md-surface-container-high text-md-on-surface-variant hover:text-md-on-surface"
            }`}
          >
            {stageMeta[targetStage].label}
          </button>
        ))}
        <button onClick={() => onEdit(item)} className="rounded-full px-2 py-1 text-[11px] font-semibold text-md-primary hover:bg-md-primary-container">
          编辑
        </button>
      </div>
    </article>
  );
}

function AddOptionDialog({
  projectId,
  onClose,
  onCreated,
  onImageImport,
  fileInputRef,
}: {
  projectId: string;
  onClose: () => void;
  onCreated: () => Promise<void>;
  onImageImport: (files: FileList) => Promise<void>;
  fileInputRef: RefObject<HTMLInputElement | null>;
}) {
  const [item, setItem] = useState<DatasetItem>({
    id: "",
    projectId,
    type: "text",
    name: "",
    content: "",
    tags: [],
    createdAt: "",
    updatedAt: "",
  });

  const handleCreate = async () => {
    if (!item.name.trim() && !item.url?.trim() && !item.content?.trim()) return;
    const created = await createItem({
      projectId,
      type: "text",
      name: item.name.trim() || item.url?.trim() || item.content?.trim().slice(0, 60) || "未命名候选项",
      content: item.content,
      url: item.url,
      priceNote: item.priceNote,
      pros: item.pros,
      cons: item.cons,
      doubts: item.doubts,
      tags: item.tags,
    });
    await setOptionReviewStage(projectId, created.id, "inbox");
    await onCreated();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 animate-fade-in">
      <div className="surface-card mx-4 max-h-[86vh] w-full max-w-xl space-y-4 overflow-auto p-6">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-md-on-surface">添加候选项</h3>
          <button onClick={onClose} className="chrome-icon-button"><X size={18} /></button>
        </div>
        <button onClick={() => fileInputRef.current?.click()} className="w-full rounded-lg border border-dashed border-md-outline-variant bg-md-surface-container-low p-5 text-left transition hover:border-md-primary">
          <div className="flex items-center gap-3">
            <Upload size={22} className="text-google-blue" />
            <div>
              <p className="text-sm font-semibold text-md-on-surface">导入图片或本地截图</p>
              <p className="text-xs text-md-on-surface-variant">图片会作为 Blob 保存在本地 IndexedDB</p>
            </div>
          </div>
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          onChange={(event) => event.target.files && onImageImport(event.target.files)}
          className="hidden"
        />
        <div className="flex items-center gap-2 text-xs font-semibold text-md-on-surface-variant">
          <Link size={14} />
          文本 / URL 候选项
        </div>
        <OptionFields item={item} setItem={setItem} />
        <div className="flex justify-end gap-2">
          <button onClick={onClose} className="secondary-action">取消</button>
          <button onClick={handleCreate} className="primary-action">加入 Inbox</button>
        </div>
      </div>
    </div>
  );
}

function OptionFields({
  item,
  setItem,
}: {
  item: DatasetItem;
  setItem: (item: DatasetItem) => void;
}) {
  return (
    <div className="space-y-3">
      <input value={item.name} onChange={(event) => setItem({ ...item, name: event.target.value })} placeholder="候选项名称" className="form-input" />
      <input value={item.url || ""} onChange={(event) => setItem({ ...item, url: event.target.value })} placeholder="URL（仅保存链接，不在线抓取）" className="form-input" />
      <textarea value={item.content || ""} onChange={(event) => setItem({ ...item, content: event.target.value })} placeholder="摘要或说明" rows={3} className="form-input resize-none" />
      <div className="grid gap-3 sm:grid-cols-2">
        <input value={item.priceNote || ""} onChange={(event) => setItem({ ...item, priceNote: event.target.value })} placeholder="价格 / 成本" className="form-input" />
        <input value={item.doubts || ""} onChange={(event) => setItem({ ...item, doubts: event.target.value })} placeholder="疑虑" className="form-input" />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <textarea value={item.pros || ""} onChange={(event) => setItem({ ...item, pros: event.target.value })} placeholder="优点" rows={2} className="form-input resize-none" />
        <textarea value={item.cons || ""} onChange={(event) => setItem({ ...item, cons: event.target.value })} placeholder="缺点" rows={2} className="form-input resize-none" />
      </div>
    </div>
  );
}
