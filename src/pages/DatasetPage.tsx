import { useCallback, useEffect, useState, useRef } from "react";
import { useNavigation } from "../stores/navigationStore";
import { getProject } from "../db/repositories/projectRepository";
import { getItemsByProject, createItem, softDeleteItem, updateItem } from "../db/repositories/itemRepository";
import { createAsset, getAssetByItemId } from "../db/repositories/assetRepository";
import { db } from "../db/db";
import type { Project } from "../types/project";
import type { DatasetItem } from "../types/item";
import { formatFileSize } from "../utils/file";
import { Plus, Trash2, X, Image, Upload } from "lucide-react";

export function DatasetPage() {
  const { page } = useNavigation();
  const projectId = page.route === "dataset" ? page.projectId : "";
  const [project, setProject] = useState<Project | null>(null);
  const [items, setItems] = useState<DatasetItem[]>([]);
  const [showImporter, setShowImporter] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [editingItem, setEditingItem] = useState<DatasetItem | null>(null);
  const [imageUrls, setImageUrls] = useState<Map<string, string>>(new Map());
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [textInput, setTextInput] = useState("");

  const loadItems = useCallback(async () => {
    if (!projectId) return;
    const allItems = await getItemsByProject(projectId);
    setItems(allItems);
  }, [projectId]);

  useEffect(() => {
    if (!projectId) return;
    (async () => {
      const p = await getProject(projectId);
      setProject(p || null);
      await loadItems();
    })();
  }, [projectId, loadItems]);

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

  const handleImageImport = async (files: FileList) => {
    if (!projectId) return;
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (!file.type.startsWith("image/")) continue;
      const blob = new Blob([await file.arrayBuffer()], { type: file.type });
      const name = file.name.replace(/\.[^.]+$/, "");
      const item = await createItem({ projectId, type: "image", name, fileName: file.name, fileSize: file.size, mimeType: file.type });
      const asset = await createAsset(projectId, item.id, blob, file.type);
      await db.items.update(item.id, { assetId: asset.id });
      item.assetId = asset.id;
    }
    await loadItems();
    setShowImporter(false);
  };

  const handleTextImport = async () => {
    if (!projectId || !textInput.trim()) return;
    const lines = textInput.split("\n").filter((l) => l.trim());
    for (const line of lines) {
      await createItem({ projectId, type: "text", name: line.trim().slice(0, 60), content: line.trim() });
    }
    setTextInput("");
    await loadItems();
    setShowImporter(false);
  };

  const handleDelete = async (id: string) => {
    await softDeleteItem(id);
    await loadItems();
    setDeleteTarget(null);
  };

  const handleAddTag = async (item: DatasetItem, tag: string) => {
    if (!tag.trim()) return;
    await updateItem(item.id, { tags: [...item.tags, tag.trim()] });
    await loadItems();
  };

  const handleRemoveTag = async (item: DatasetItem, tag: string) => {
    await updateItem(item.id, { tags: item.tags.filter((t) => t !== tag) });
    await loadItems();
  };

  const handleSaveEdit = async () => {
    if (!editingItem) return;
    await updateItem(editingItem.id, { name: editingItem.name, content: editingItem.content, source: editingItem.source });
    setEditingItem(null);
    await loadItems();
  };

  if (!project) return <p className="text-md-on-surface-variant">加载中...</p>;

  return (
    <div className="max-w-6xl mx-auto space-y-5 animate-fade-in"
      onDragOver={(e) => e.preventDefault()}
      onDrop={async (e) => { e.preventDefault(); if (e.dataTransfer.files.length > 0) await handleImageImport(e.dataTransfer.files); }}
    >
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-medium text-md-on-surface" style={{ fontFamily: "'Google Sans', sans-serif" }}>数据集管理</h1>
          <p className="text-sm text-md-on-surface-variant mt-1">{items.length} 个{project.itemType === "image" ? "图片" : "文本"}项</p>
        </div>
        <button
          onClick={() => setShowImporter(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-2xl text-sm font-medium text-md-on-primary bg-md-primary hover:shadow-md hover:brightness-110 transition-all duration-200"
        >
          <Plus size={18} />
          导入数据
        </button>
      </div>

      {showImporter && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 animate-fade-in">
          <div className="bg-md-surface-container-high rounded-3xl p-6 max-w-lg w-full mx-4 space-y-4 shadow-lg">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-medium text-md-on-surface">导入{project.itemType === "image" ? "图片" : "文本"}</h3>
              <button onClick={() => setShowImporter(false)} className="w-8 h-8 rounded-full flex items-center justify-center text-md-on-surface-variant hover:bg-md-surface-container-highest transition-colors">
                <X size={20} />
              </button>
            </div>
            {project.itemType === "image" ? (
              <div>
                <button onClick={() => fileInputRef.current?.click()} className="w-full border-2 border-dashed border-md-outline-variant rounded-3xl p-10 text-center hover:border-md-primary transition-colors">
                  <Upload size={36} className="mx-auto text-md-outline mb-3" />
                  <p className="text-sm text-md-on-surface-variant">点击选择图片或拖拽文件到此处</p>
                  <p className="text-xs text-md-outline mt-1">支持 PNG, JPG, WebP</p>
                </button>
                <input ref={fileInputRef} type="file" accept="image/*" multiple onChange={(e) => e.target.files && handleImageImport(e.target.files)} className="hidden" />
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-sm text-md-on-surface-variant">请在下方粘贴文本，每行一个候选项。</p>
                <textarea value={textInput} onChange={(e) => setTextInput(e.target.value)} rows={8}
                  className="w-full px-4 py-3 bg-md-surface-container-highest border border-md-outline-variant rounded-2xl text-sm text-md-on-surface placeholder:text-md-outline focus:outline-none focus:border-md-primary resize-none transition-colors"
                  placeholder="候选项 1&#10;候选项 2&#10;候选项 3" />
                <button onClick={handleTextImport} disabled={!textInput.trim()}
                  className="w-full py-2.5 rounded-2xl text-sm font-medium text-md-on-primary bg-md-primary hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed transition-all">
                  导入 {textInput.trim().split("\n").filter((l) => l.trim()).length || 0} 项
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {editingItem && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 animate-fade-in">
          <div className="bg-md-surface-container-high rounded-3xl p-6 max-w-lg w-full mx-4 space-y-4 max-h-[80vh] overflow-auto shadow-lg">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-medium text-md-on-surface">编辑项目</h3>
              <button onClick={() => setEditingItem(null)} className="w-8 h-8 rounded-full flex items-center justify-center text-md-on-surface-variant hover:bg-md-surface-container-highest transition-colors">
                <X size={20} />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-md-on-surface-variant mb-1.5">名称</label>
                <input value={editingItem.name} onChange={(e) => setEditingItem({ ...editingItem, name: e.target.value })}
                  className="w-full px-4 py-2.5 bg-md-surface-container-highest border border-md-outline-variant rounded-2xl text-sm text-md-on-surface focus:outline-none focus:border-md-primary transition-colors" />
              </div>
              {editingItem.type === "text" && (
                <div>
                  <label className="block text-xs font-medium text-md-on-surface-variant mb-1.5">内容</label>
                  <textarea value={editingItem.content || ""} onChange={(e) => setEditingItem({ ...editingItem, content: e.target.value })} rows={3}
                    className="w-full px-4 py-2.5 bg-md-surface-container-highest border border-md-outline-variant rounded-2xl text-sm text-md-on-surface focus:outline-none focus:border-md-primary resize-none transition-colors" />
                </div>
              )}
              <div>
                <label className="block text-xs font-medium text-md-on-surface-variant mb-1.5">标签: {editingItem.tags.join(", ") || "(无)"}</label>
              </div>
              <div className="flex gap-2 justify-end pt-2">
                <button onClick={() => setEditingItem(null)} className="px-5 py-2.5 rounded-2xl text-sm font-medium text-md-primary hover:bg-md-primary-container/20 transition-colors">取消</button>
                <button onClick={handleSaveEdit} className="px-5 py-2.5 rounded-2xl text-sm font-medium text-md-on-primary bg-md-primary hover:brightness-110 transition-all">保存</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {items.length === 0 ? (
        <div className="text-center py-24 bg-md-surface-container-low rounded-3xl">
          <Image size={48} className="mx-auto text-md-outline mb-3" />
          <p className="text-md-on-surface-variant text-sm">暂无数据项，请导入数据开始使用</p>
          <p className="text-xs text-md-outline mt-1">支持拖拽文件到此处</p>
        </div>
      ) : (
        <div className={`grid gap-4 ${project.itemType === "image" ? "grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5" : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"}`}>
          {items.map((item) => (
            <div key={item.id} className="bg-md-surface-container-low rounded-3xl overflow-hidden hover:bg-md-surface-container-high transition-all duration-200 border border-transparent hover:border-md-outline-variant">
              {item.type === "image" ? (
                <div className="aspect-square bg-md-surface-container-highest flex items-center justify-center">
                  {imageUrls.has(item.id) ? (
                    <img src={imageUrls.get(item.id)} alt={item.name} className="w-full h-full object-cover" loading="lazy" />
                  ) : (
                    <Image size={32} className="text-md-outline" />
                  )}
                </div>
              ) : (
                <div className="p-3 min-h-[80px]">
                  <p className="text-xs text-md-on-surface leading-relaxed line-clamp-3">{item.content || item.name}</p>
                </div>
              )}
              <div className="p-3 space-y-2">
                <p className="text-xs text-md-on-surface font-medium truncate" title={item.name}>{item.name}</p>
                {item.fileSize && <p className="text-xs text-md-outline">{formatFileSize(item.fileSize)}</p>}
                {item.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {item.tags.map((tag) => (
                      <span key={tag} className="px-2 py-0.5 bg-md-secondary-container text-md-on-secondary-container rounded-full text-xs flex items-center gap-1 font-medium">
                        {tag}
                        <button onClick={() => handleRemoveTag(item, tag)} className="hover:text-md-error transition-colors"><X size={10} /></button>
                      </span>
                    ))}
                  </div>
                )}
                <div className="flex gap-1">
                  <input placeholder="添加标签..."
                    className="flex-1 px-3 py-1.5 bg-md-surface-container-highest border border-md-outline-variant rounded-full text-xs text-md-on-surface placeholder:text-md-outline focus:outline-none focus:border-md-primary transition-colors"
                    onKeyDown={(e) => { if (e.key === "Enter") { handleAddTag(item, (e.target as HTMLInputElement).value); (e.target as HTMLInputElement).value = ""; } }} />
                  <button onClick={() => setEditingItem(item)} className="px-2.5 py-1.5 rounded-full text-xs font-medium text-md-primary hover:bg-md-primary-container/20 transition-colors">编辑</button>
                  <button onClick={() => setDeleteTarget(item.id)} className="w-7 h-7 rounded-full flex items-center justify-center text-md-on-surface-variant hover:bg-md-error-container hover:text-md-on-error-container transition-colors">
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {deleteTarget && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 animate-fade-in">
          <div className="bg-md-surface-container-high rounded-3xl p-6 max-w-sm w-full mx-4 space-y-5 shadow-lg">
            <h3 className="text-lg font-medium text-md-on-surface">确认删除？</h3>
            <p className="text-sm text-md-on-surface-variant">此操作将软删除数据项，历史比赛数据将被保留。</p>
            <div className="flex gap-2 justify-end">
              <button onClick={() => setDeleteTarget(null)} className="px-5 py-2.5 rounded-2xl text-sm font-medium text-md-primary hover:bg-md-primary-container/20 transition-colors">取消</button>
              <button onClick={() => handleDelete(deleteTarget)} className="px-5 py-2.5 rounded-2xl text-sm font-medium text-md-on-error bg-md-error hover:brightness-110 transition-all">删除</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
