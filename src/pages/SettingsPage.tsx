import { Trash2, AlertTriangle, Info } from "lucide-react";
import { db } from "../db/db";

export function SettingsPage() {
  const handleClearAll = async () => {
    if (!window.confirm("此操作将永久删除所有数据，无法撤销。确定要继续吗？")) return;
    await db.delete(); window.location.reload();
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-fade-in">
      <h1 className="text-2xl font-medium text-md-on-surface" style={{ fontFamily: "'Google Sans', sans-serif" }}>设置</h1>

      <div className="bg-md-surface-container-low rounded-3xl p-6 space-y-5">
        <h2 className="font-medium text-md-on-surface">数据管理</h2>
        <div className="bg-amber-900/15 border border-amber-900/30 rounded-2xl p-4 flex items-start gap-3">
          <AlertTriangle size={20} className="text-md-warning shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-md-warning">仅本地存储</p>
            <p className="text-xs text-amber-300/70 mt-1 leading-relaxed">所有数据存储在浏览器的本地 IndexedDB 中。清除浏览器数据、使用隐私/无痕模式或更换浏览器都将导致数据丢失。请定期导出项目备份。</p>
          </div>
        </div>
        <div className="border-t border-md-outline-variant pt-4">
          <button onClick={handleClearAll} className="flex items-center gap-2 px-4 py-2.5 rounded-2xl text-sm font-medium text-md-on-error bg-md-error-container/30 hover:bg-md-error-container/50 border border-md-error/20 transition-all">
            <Trash2 size={16} /> 删除所有数据
          </button>
          <p className="text-xs text-md-outline mt-2">此操作不可撤销，执行前请确保已导出项目备份。</p>
        </div>
      </div>

      <div className="bg-md-surface-container-low rounded-3xl p-6">
        <h2 className="font-medium text-md-on-surface mb-2 flex items-center gap-2"><Info size={16} /> 关于</h2>
        <p className="text-sm text-md-on-surface-variant">Pairwise Studio v0.1.0 (MVP)</p>
        <p className="text-xs text-md-outline mt-1 leading-relaxed">基于 Material Design 3 的纯前端成对比较排序与分析工具。支持图片和文本项目，提供 Elo 积分排名、多维度分析报告和完整的导入导出功能。</p>
      </div>
    </div>
  );
}
