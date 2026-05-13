import { useEffect, useState, useCallback, useMemo, useRef } from "react";
import { useNavigation } from "../stores/navigationStore";
import { getCompetition, updateCompetitionStatus } from "../db/repositories/competitionRepository";
import { getComparisonsByCompetition, createComparison, deleteComparison, getLatestComparison } from "../db/repositories/comparisonRepository";
import { getAssetByItemId } from "../db/repositories/assetRepository";
import { selectNextPair } from "../logic/pairing/smartPairSelector";
import { computeRankings } from "../logic/rating/elo";
import type { Competition, ParticipantSnapshot } from "../types/competition";
import type { Comparison, ComparisonResult } from "../types/comparison";
import type { RatingSnapshot } from "../types/report";
import { Play, Pause, RotateCcw, ChevronLeft, ChevronRight, Flag } from "lucide-react";

const modeLabels: Record<string, string> = {
  elo_ladder: "Elo 积分排位赛", smart_sampling: "智能采样赛", single_elimination: "单淘汰赛", round_robin: "循环赛", swiss: "瑞士轮",
};

export function CompetitionPlayPage() {
  const { page, navigate } = useNavigation();
  const projectId = page.route === "competition-play" ? page.projectId : "";
  const competitionId = page.route === "competition-play" ? page.competitionId : "";
  const [competition, setCompetition] = useState<Competition | null>(null);
  const [comparisons, setComparisons] = useState<Comparison[]>([]);
  const [ratings, setRatings] = useState<RatingSnapshot[]>([]);
  const [imageUrls, setImageUrls] = useState<Map<string, string>>(new Map());
  const [paused, setPaused] = useState(false);
  const [comparisonCount, setComparisonCount] = useState(0);
  const [lastActionTime, setLastActionTime] = useState(() => Date.now());
  const isProcessing = useRef(false);

  useEffect(() => {
    if (!competitionId || !projectId) return;
    (async () => {
      const comp = await getCompetition(competitionId); if (!comp) return; setCompetition(comp);
      if (comp.status === "draft") { await updateCompetitionStatus(competitionId, "running", { startedAt: new Date().toISOString() }); comp.status = "running"; }
      setPaused(comp.status === "paused");
      const comps = await getComparisonsByCompetition(competitionId);
      setComparisons(comps);
      setRatings(computeRankings(comp.participantItemIds, comps));
      setComparisonCount(comps.filter((c) => c.result !== "skip").length);
    })();
  }, [competitionId, projectId]);

  useEffect(() => {
    const urls = new Map<string, string>();
    let cancelled = false;

    const loadUrls = async () => {
      for (const p of competition?.participantSnapshot || []) {
        if (p.type === "image" && p.assetId) { const asset = await getAssetByItemId(p.itemId); if (asset) urls.set(p.itemId, URL.createObjectURL(asset.blob)); }
      }
      if (cancelled) {
        urls.forEach((url) => URL.revokeObjectURL(url));
        return;
      }
      setImageUrls(urls);
    };

    loadUrls();
    return () => {
      cancelled = true;
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [competition]);

  const selectPair = useCallback(() => {
    if (!competition) return null;
    const pair = selectNextPair(competition.participantSnapshot, comparisons, ratings, competition.settings.targetTopK);
    if (!pair) return null;
    const left = competition.participantSnapshot.find((p) => p.itemId === pair.leftItemId);
    const right = competition.participantSnapshot.find((p) => p.itemId === pair.rightItemId);
    return left && right ? { left, right } : null;
  }, [competition, comparisons, ratings]);

  const currentPair = useMemo(() => {
    if (paused || !competition) return null;
    return selectPair();
  }, [paused, competition, selectPair]);

  const handleEnd = useCallback(async () => {
    if (!competition) return;
    await updateCompetitionStatus(competition.id, "completed", { completedAt: new Date().toISOString() });
    navigate({ route: "competition-results", projectId: projectId || "", competitionId: competition.id });
  }, [competition, navigate, projectId]);

  const handleResult = useCallback(async (result: ComparisonResult) => {
    if (!competition || !projectId || !currentPair || isProcessing.current || paused) return;
    isProcessing.current = true;
    const comparison = await createComparison({ projectId, competitionId: competition.id, leftItemId: currentPair.left.itemId, rightItemId: currentPair.right.itemId, result, durationMs: Date.now() - lastActionTime });
    const newComparisons = [...comparisons, comparison];
    setComparisons(newComparisons);
    setRatings(computeRankings(competition.participantItemIds, newComparisons));
    setComparisonCount(newComparisons.filter((c) => c.result !== "skip").length);
    setLastActionTime(Date.now());
    if (competition.settings.maxComparisons && comparisonCount + 1 >= competition.settings.maxComparisons) await handleEnd();
    isProcessing.current = false;
  }, [competition, projectId, currentPair, comparisons, lastActionTime, paused, comparisonCount, handleEnd]);

  const handleUndo = useCallback(async () => {
    if (!competition) return;
    const latest = await getLatestComparison(competition.id); if (!latest) return;
    await deleteComparison(latest.id);
    const newComparisons = comparisons.filter((c) => c.id !== latest.id);
    setComparisons(newComparisons);
    setRatings(computeRankings(competition.participantItemIds, newComparisons));
    setComparisonCount(newComparisons.filter((c) => c.result !== "skip").length);
  }, [competition, comparisons]);

  const handleTogglePause = async () => {
    if (!competition) return;
    if (paused) { await updateCompetitionStatus(competition.id, "running"); setPaused(false); }
    else { await updateCompetitionStatus(competition.id, "paused"); setPaused(true); }
  };

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (paused || !competition || isProcessing.current) return;
      if (e.ctrlKey && e.key === "z") { e.preventDefault(); handleUndo(); return; }
      switch (e.key) {
        case "a": case "A": case "ArrowLeft": e.preventDefault(); handleResult("left_win"); break;
        case "d": case "D": case "ArrowRight": e.preventDefault(); handleResult("right_win"); break;
        case "s": case "S": e.preventDefault(); if (competition.settings.allowDraw) handleResult("draw"); break;
        case "x": case "X": e.preventDefault(); if (competition.settings.allowBothBad) handleResult("both_bad"); break;
        case " ": e.preventDefault(); handleResult("skip"); break;
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [paused, competition, handleResult, handleUndo]);

  if (!competition) return <p className="text-md-on-surface-variant">加载中...</p>;

  const blind = competition.settings.blindMode;
  const maxComp = competition.settings.maxComparisons || 0;
  const progress = maxComp > 0 ? Math.round((comparisonCount / maxComp) * 100) : 0;
  const topK = competition.settings.targetTopK || 10;

  const renderItem = (p: ParticipantSnapshot) => (
    <div className="flex-1 flex flex-col items-center justify-center p-6 min-h-0">
      {p.type === "image" && imageUrls.has(p.itemId) ? (
        <img src={imageUrls.get(p.itemId)} alt={blind ? "" : p.name} className="max-w-full max-h-[50vh] object-contain rounded-2xl" />
      ) : p.type === "text" ? (
        <div className="text-sm text-md-on-surface max-h-[50vh] overflow-auto whitespace-pre-wrap text-center leading-relaxed">{p.content || p.name}</div>
      ) : (
        <div className="text-md-outline text-sm">无法预览</div>
      )}
      {!blind && <p className="text-xs text-md-on-surface-variant mt-3 truncate max-w-full text-center font-medium">{p.name}</p>}
    </div>
  );

  return (
    <div className="flex flex-col h-full -m-6">
      <div className="flex items-center justify-between px-5 py-3 bg-md-surface-container-lowest border-b border-md-outline-variant shrink-0">
        <div className="flex items-center gap-3 text-sm">
          <span className="font-medium text-md-on-surface">{competition.name}</span>
          <span className="text-md-outline">·</span>
          <span className="text-xs text-md-outline">{modeLabels[competition.mode] || competition.mode}</span>
          <span className="text-md-outline">·</span>
          <span className="text-md-on-surface-variant">{comparisonCount} 次比较</span>
          {maxComp > 0 && (<><span className="text-md-outline">·</span><span className="text-md-on-surface-variant">{progress}%</span>
            <div className="w-20 h-1.5 bg-md-surface-container-highest rounded-full overflow-hidden">
              <div className="h-full bg-md-primary rounded-full transition-all duration-300" style={{ width: `${progress}%` }} /></div></>)}
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-md-outline">Top {topK} 稳定性</span>
          <button onClick={handleTogglePause} className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors ${paused ? "bg-md-primary-container text-md-on-primary-container" : "text-md-on-surface-variant hover:bg-md-surface-container-highest"}`} title={paused ? "继续" : "暂停"}>
            {paused ? <Play size={18} /> : <Pause size={18} />}
          </button>
          <button onClick={handleEnd} className="w-9 h-9 rounded-full flex items-center justify-center text-md-on-surface-variant hover:bg-md-surface-container-highest transition-colors" title="结束比赛">
            <Flag size={18} />
          </button>
        </div>
      </div>

      {paused ? (
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center space-y-4">
            <Pause size={48} className="mx-auto text-md-outline" />
            <p className="text-md-on-surface-variant">比赛已暂停</p>
            <button onClick={handleTogglePause} className="px-5 py-2.5 rounded-2xl text-sm font-medium text-md-on-primary bg-md-primary hover:brightness-110 transition-all">继续比赛</button>
          </div>
        </div>
      ) : currentPair ? (
        <div className="flex-1 flex min-h-0">
          <div className="flex-1 border-r border-md-outline-variant bg-md-surface-container-lowest/50 flex items-center justify-center min-w-0">{renderItem(currentPair.left)}</div>
          <div className="flex flex-col items-center justify-center px-2 shrink-0 w-16"><span className="text-xs font-bold text-md-outline uppercase">VS</span></div>
          <div className="flex-1 border-l border-md-outline-variant bg-md-surface-container-lowest/50 flex items-center justify-center min-w-0">{renderItem(currentPair.right)}</div>
        </div>
      ) : (
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center space-y-4">
            <Flag size={48} className="mx-auto text-md-outline" />
            <p className="text-md-on-surface-variant">所有组合已比较完毕</p>
            <button onClick={handleEnd} className="px-5 py-2.5 rounded-2xl text-sm font-medium text-md-on-primary bg-md-primary hover:brightness-110 transition-all">结束比赛并查看结果</button>
          </div>
        </div>
      )}

      <div className="bg-md-surface-container-lowest border-t border-md-outline-variant px-4 py-4 shrink-0">
        <div className="flex items-center justify-center gap-2">
          <button onClick={() => handleResult("left_win")} disabled={paused || !currentPair}
            className="flex items-center gap-2 px-6 py-3 rounded-2xl text-sm font-medium text-md-on-primary bg-md-primary hover:shadow-md hover:brightness-110 disabled:opacity-30 disabled:cursor-not-allowed transition-all duration-200">
            <ChevronLeft size={18} /> 左边更好 (A)
          </button>
          {competition.settings.allowDraw && (
            <button onClick={() => handleResult("draw")} disabled={paused || !currentPair}
              className="px-4 py-3 rounded-2xl text-sm font-medium text-md-on-surface-variant hover:bg-md-surface-container-highest disabled:opacity-30 disabled:cursor-not-allowed transition-all">差不多 (S)</button>
          )}
          {competition.settings.allowBothBad && (
            <button onClick={() => handleResult("both_bad")} disabled={paused || !currentPair}
              className="px-4 py-3 rounded-2xl text-sm font-medium text-md-on-surface-variant hover:bg-md-surface-container-highest disabled:opacity-30 disabled:cursor-not-allowed transition-all">都不好 (X)</button>
          )}
          <button onClick={() => handleResult("skip")} disabled={paused || !currentPair}
            className="px-4 py-3 rounded-2xl text-sm font-medium text-md-on-surface-variant hover:bg-md-surface-container-highest disabled:opacity-30 disabled:cursor-not-allowed transition-all">跳过 (空格)</button>
          <button onClick={() => handleResult("right_win")} disabled={paused || !currentPair}
            className="flex items-center gap-2 px-6 py-3 rounded-2xl text-sm font-medium text-md-on-primary bg-md-primary hover:shadow-md hover:brightness-110 disabled:opacity-30 disabled:cursor-not-allowed transition-all duration-200">
            右边更好 (D) <ChevronRight size={18} />
          </button>
        </div>
        <div className="flex justify-center mt-2">
          <button onClick={handleUndo} disabled={comparisons.length === 0}
            className="flex items-center gap-1 px-3 py-1.5 rounded-full text-xs text-md-outline hover:text-md-primary hover:bg-md-primary-container/20 disabled:opacity-30 transition-all">
            <RotateCcw size={12} /> 撤销 (Ctrl+Z)
          </button>
        </div>
      </div>
    </div>
  );
}
