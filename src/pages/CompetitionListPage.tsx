import { useEffect, useState } from "react";
import { useNavigation } from "../stores/navigationStore";
import { getProject } from "../db/repositories/projectRepository";
import { getCompetitionsByProject } from "../db/repositories/competitionRepository";
import type { Project } from "../types/project";
import type { Competition } from "../types/competition";
import { formatDate } from "../utils/date";
import { Trophy, Play, Pause, CheckCircle, Plus } from "lucide-react";

const modeLabels: Record<string, string> = {
  elo_ladder: "Elo 积分排位赛", smart_sampling: "智能采样赛", single_elimination: "单淘汰赛", round_robin: "循环赛", swiss: "瑞士轮",
};
const statusLabels: Record<string, string> = {
  draft: "草稿", running: "进行中", paused: "已暂停", completed: "已完成", archived: "已归档",
};

export function CompetitionListPage() {
  const { page, navigate } = useNavigation();
  const projectId = page.route === "competition-list" ? page.projectId : "";
  const [project, setProject] = useState<Project | null>(null);
  const [competitions, setCompetitions] = useState<Competition[]>([]);

  useEffect(() => {
    if (!projectId) return;
    (async () => { const p = await getProject(projectId); setProject(p || null); setCompetitions(await getCompetitionsByProject(projectId)); })();
  }, [projectId]);

  const statusIcon = (s: Competition["status"]) => {
    switch (s) { case "draft": return <Plus size={14} className="text-md-outline" />; case "running": return <Play size={14} className="text-md-success" />; case "paused": return <Pause size={14} className="text-md-warning" />; case "completed": return <CheckCircle size={14} className="text-md-primary" />; case "archived": return <Trophy size={14} className="text-md-outline" />; }
  };
  const statusColor = (s: Competition["status"]) => {
    switch (s) { case "draft": return "bg-md-surface-container-highest text-md-on-surface-variant"; case "running": return "bg-green-900/20 text-md-success"; case "paused": return "bg-amber-900/20 text-md-warning"; case "completed": return "bg-md-primary-container/30 text-md-primary"; case "archived": return "bg-md-surface-container-highest text-md-outline"; return ""; }
  };

  if (!project) return <p className="text-md-on-surface-variant">加载中...</p>;

  return (
    <div className="max-w-4xl mx-auto space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-medium text-md-on-surface" style={{ fontFamily: "'Google Sans', sans-serif" }}>比赛列表</h1>
          <p className="text-sm text-md-on-surface-variant mt-1">{project.name}</p>
        </div>
        <button onClick={() => navigate({ route: "competition-create", projectId: project.id })}
          className="flex items-center gap-2 px-4 py-2.5 rounded-2xl text-sm font-medium text-md-on-primary bg-md-primary hover:shadow-md hover:brightness-110 transition-all duration-200">
          <Plus size={18} /> 新建比赛
        </button>
      </div>
      {competitions.length === 0 ? (
        <div className="text-center py-24 bg-md-surface-container-low rounded-3xl">
          <Trophy size={48} className="mx-auto text-md-outline mb-3" />
          <p className="text-md-on-surface-variant text-sm">暂无比赛</p>
          <p className="text-xs text-md-outline mt-1">创建一场比赛开始成对比较</p>
        </div>
      ) : (
        <div className="space-y-3">
          {competitions.map((comp) => (
            <div key={comp.id} className="bg-md-surface-container-low rounded-3xl p-5 transition-all duration-200 border border-transparent hover:border-md-outline-variant">
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    {statusIcon(comp.status)}
                    <h3 className="font-medium text-md-on-surface truncate">{comp.name}</h3>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusColor(comp.status)}`}>{statusLabels[comp.status]}</span>
                  </div>
                  {comp.description && <p className="text-xs text-md-on-surface-variant mt-1 truncate">{comp.description}</p>}
                  <div className="flex gap-3 mt-2 text-xs text-md-outline">
                    <span className="font-medium">{modeLabels[comp.mode] || comp.mode}</span>
                    <span>{comp.dimension}</span>
                    <span>{comp.participantItemIds.length} 人参选</span>
                    {comp.createdAt && <span>创建于 {formatDate(comp.createdAt)}</span>}
                  </div>
                </div>
                <button onClick={() => {
                  if (comp.status === "completed") navigate({ route: "competition-report", projectId: project.id, competitionId: comp.id });
                  else if (comp.status === "running" || comp.status === "paused") navigate({ route: "competition-play", projectId: project.id, competitionId: comp.id });
                  else navigate({ route: "competition-play", projectId: project.id, competitionId: comp.id });
                }} className="px-5 py-2.5 rounded-2xl text-sm font-medium text-md-on-secondary-container bg-md-secondary-container hover:brightness-110 transition-all shrink-0 ml-4">
                  {comp.status === "completed" ? "查看报告" : comp.status === "running" ? "继续比赛" : "开始比赛"}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
