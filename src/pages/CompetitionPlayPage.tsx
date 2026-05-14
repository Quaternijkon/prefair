import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Flag, Pause, Play, RotateCcw } from "lucide-react";
import { useNavigation } from "../stores/navigationStore";
import { getCompetition, updateCompetitionStatus } from "../db/repositories/competitionRepository";
import {
  createComparison,
  deleteComparison,
  getComparisonsByCompetition,
  getLatestComparison,
} from "../db/repositories/comparisonRepository";
import { getAssetByItemId } from "../db/repositories/assetRepository";
import { createComparisonNote } from "../db/repositories/decisionRepository";
import { selectNextPair } from "../logic/pairing/smartPairSelector";
import { computeRankings } from "../logic/rating/elo";
import type { Competition, ParticipantSnapshot } from "../types/competition";
import type { Comparison, ComparisonResult } from "../types/comparison";
import type { RatingSnapshot } from "../types/report";

const modeLabels: Record<string, string> = {
  elo_ladder: "Elo 排位",
  smart_sampling: "智能快排",
  single_elimination: "锦标赛",
  round_robin: "循环赛",
  swiss: "瑞士轮",
};

const quickReasonTags = ["更省钱", "风险更低", "体验更好", "更容易执行", "更符合直觉", "信息不足"];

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
  const [noteText, setNoteText] = useState("");
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const isProcessing = useRef(false);

  useEffect(() => {
    if (!competitionId || !projectId) return;
    (async () => {
      const loadedCompetition = await getCompetition(competitionId);
      if (!loadedCompetition) return;
      if (loadedCompetition.status === "draft") {
        await updateCompetitionStatus(competitionId, "running", { startedAt: new Date().toISOString() });
        loadedCompetition.status = "running";
      }
      const loadedComparisons = await getComparisonsByCompetition(competitionId);
      setCompetition(loadedCompetition);
      setPaused(loadedCompetition.status === "paused");
      setComparisons(loadedComparisons);
      setRatings(computeRankings(loadedCompetition.participantItemIds, loadedComparisons));
      setComparisonCount(loadedComparisons.filter((comparison) => comparison.result !== "skip" && comparison.result !== "unsure").length);
    })();
  }, [competitionId, projectId]);

  useEffect(() => {
    const urls = new Map<string, string>();
    let cancelled = false;
    const loadUrls = async () => {
      for (const participant of competition?.participantSnapshot || []) {
        if (participant.type === "image" && participant.assetId) {
          const asset = await getAssetByItemId(participant.itemId);
          if (asset) urls.set(participant.itemId, URL.createObjectURL(asset.blob));
        }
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
    const pair = selectNextPair(
      competition.participantSnapshot,
      comparisons,
      ratings,
      competition.settings.targetTopK,
      competition.mode
    );
    if (!pair) return null;
    const left = competition.participantSnapshot.find((participant) => participant.itemId === pair.leftItemId);
    const right = competition.participantSnapshot.find((participant) => participant.itemId === pair.rightItemId);
    return left && right ? { left, right } : null;
  }, [competition, comparisons, ratings]);

  const currentPair = useMemo(() => {
    if (paused || !competition) return null;
    return selectPair();
  }, [competition, paused, selectPair]);

  const handleEnd = useCallback(async () => {
    if (!competition) return;
    await updateCompetitionStatus(competition.id, "completed", { completedAt: new Date().toISOString() });
    navigate({ route: "competition-results", projectId, competitionId: competition.id });
  }, [competition, navigate, projectId]);

  const handleResult = useCallback(
    async (result: ComparisonResult) => {
      if (!competition || !projectId || !currentPair || isProcessing.current || paused) return;
      isProcessing.current = true;
      const comparison = await createComparison({
        projectId,
        competitionId: competition.id,
        leftItemId: currentPair.left.itemId,
        rightItemId: currentPair.right.itemId,
        result,
        durationMs: Date.now() - lastActionTime,
      });
      if (noteText.trim() || selectedTags.length > 0 || result === "unsure") {
        await createComparisonNote({
          projectId,
          competitionId: competition.id,
          comparisonId: comparison.id,
          winnerReason: result === "unsure" ? undefined : noteText.trim() || undefined,
          uncertaintyReason: result === "unsure" ? noteText.trim() || "本次判断不确定" : undefined,
          tags: selectedTags,
        });
      }
      const nextComparisons = [...comparisons, comparison];
      const nextComparisonCount = nextComparisons.filter(
        (candidate) => candidate.result !== "skip" && candidate.result !== "unsure"
      ).length;
      setComparisons(nextComparisons);
      setRatings(computeRankings(competition.participantItemIds, nextComparisons));
      setComparisonCount(nextComparisonCount);
      setLastActionTime(Date.now());
      setNoteText("");
      setSelectedTags([]);
      if (competition.settings.maxComparisons && nextComparisonCount >= competition.settings.maxComparisons) {
        await handleEnd();
      }
      isProcessing.current = false;
    },
    [competition, comparisons, currentPair, handleEnd, lastActionTime, noteText, paused, projectId, selectedTags]
  );

  const handleUndo = useCallback(async () => {
    if (!competition) return;
    const latest = await getLatestComparison(competition.id);
    if (!latest) return;
    await deleteComparison(latest.id);
    const nextComparisons = comparisons.filter((comparison) => comparison.id !== latest.id);
    setComparisons(nextComparisons);
    setRatings(computeRankings(competition.participantItemIds, nextComparisons));
    setComparisonCount(nextComparisons.filter((comparison) => comparison.result !== "skip" && comparison.result !== "unsure").length);
  }, [competition, comparisons]);

  const handleTogglePause = async () => {
    if (!competition) return;
    if (paused) {
      await updateCompetitionStatus(competition.id, "running");
      setPaused(false);
    } else {
      await updateCompetitionStatus(competition.id, "paused");
      setPaused(true);
    }
  };

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (paused || !competition || isProcessing.current) return;
      if (event.ctrlKey && event.key === "z") {
        event.preventDefault();
        handleUndo();
        return;
      }
      switch (event.key) {
        case "a":
        case "A":
        case "ArrowLeft":
          event.preventDefault();
          handleResult("left_win");
          break;
        case "d":
        case "D":
        case "ArrowRight":
          event.preventDefault();
          handleResult("right_win");
          break;
        case "s":
        case "S":
          event.preventDefault();
          if (competition.settings.allowDraw) handleResult("draw");
          break;
        case "x":
        case "X":
          event.preventDefault();
          if (competition.settings.allowBothBad) handleResult("both_bad");
          break;
        case "u":
        case "U":
          event.preventDefault();
          handleResult("unsure");
          break;
        case " ":
          event.preventDefault();
          handleResult("skip");
          break;
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [competition, handleResult, handleUndo, paused]);

  if (!competition) return <p className="text-md-on-surface-variant">加载中...</p>;

  const maxComparisons = competition.settings.maxComparisons || 0;
  const progress = maxComparisons > 0 ? Math.round((comparisonCount / maxComparisons) * 100) : 0;
  const sessionGoal = competition.settings.sessionSize || 12;
  const sessionProgress = Math.min((comparisonCount % sessionGoal) || comparisonCount, sessionGoal);
  const blind = competition.settings.blindMode;

  const renderItem = (participant: ParticipantSnapshot) => (
    <div className="flex min-h-0 flex-1 flex-col items-center justify-center p-6">
      {participant.type === "image" && imageUrls.has(participant.itemId) ? (
        <img src={imageUrls.get(participant.itemId)} alt={blind ? "" : participant.name} className="max-h-[50vh] max-w-full rounded-lg object-contain" />
      ) : participant.type === "text" ? (
        <div className="max-h-[50vh] overflow-auto whitespace-pre-wrap text-center text-sm leading-relaxed text-md-on-surface">
          {participant.content || participant.name}
        </div>
      ) : (
        <div className="text-sm text-md-outline">无法预览</div>
      )}
      {!blind && <p className="mt-3 max-w-full truncate text-center text-xs font-medium text-md-on-surface-variant">{participant.name}</p>}
    </div>
  );

  return (
    <div className="-m-7 flex h-full flex-col overflow-hidden rounded-[10px] border border-md-outline-variant bg-md-surface-container-low shadow-[var(--shadow-soft)]">
      <div className="shrink-0 border-b border-md-outline-variant bg-md-surface-container-lowest/80 px-5 py-3 backdrop-blur-xl">
        <div className="google-rail mb-3" />
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <span className="font-semibold text-md-on-surface">{competition.name}</span>
            <span className="text-xs text-md-outline">{modeLabels[competition.mode] || competition.mode}</span>
            <span className="text-md-on-surface-variant">{comparisonCount} 次有效比较</span>
            <span className="accent-chip">本轮 {sessionProgress}/{sessionGoal}</span>
            {maxComparisons > 0 && (
              <>
                <span className="text-md-on-surface-variant">{progress}%</span>
                <div className="h-2 w-28 overflow-hidden rounded-full bg-md-surface-container-highest">
                  <div className="h-full rounded-full bg-md-primary transition-all duration-300" style={{ width: `${progress}%` }} />
                </div>
              </>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button onClick={handleTogglePause} className={`chrome-icon-button ${paused ? "bg-md-primary-container text-md-on-primary-container" : ""}`} title={paused ? "继续" : "暂停"}>
              {paused ? <Play size={18} /> : <Pause size={18} />}
            </button>
            <button onClick={handleEnd} className="chrome-icon-button" title="结束比较">
              <Flag size={18} />
            </button>
          </div>
        </div>
      </div>

      {paused ? (
        <div className="flex flex-1 items-center justify-center">
          <div className="space-y-4 text-center">
            <Pause size={48} className="mx-auto text-md-outline" />
            <p className="text-md-on-surface-variant">比较已暂停</p>
            <button onClick={handleTogglePause} className="primary-action">继续比较</button>
          </div>
        </div>
      ) : currentPair ? (
        <div className="flex min-h-0 flex-1 flex-col gap-4 p-4 lg:flex-row">
          <div className="surface-card flex min-h-[220px] min-w-0 flex-1 items-center justify-center overflow-hidden">{renderItem(currentPair.left)}</div>
          <div className="flex shrink-0 items-center justify-center lg:w-16">
            <span className="rounded-full border border-md-outline-variant bg-md-surface-container px-3 py-2 text-xs font-bold uppercase text-md-outline shadow-sm">VS</span>
          </div>
          <div className="surface-card flex min-h-[220px] min-w-0 flex-1 items-center justify-center overflow-hidden">{renderItem(currentPair.right)}</div>
        </div>
      ) : (
        <div className="flex flex-1 items-center justify-center">
          <div className="space-y-4 text-center">
            <Flag size={48} className="mx-auto text-md-outline" />
            <p className="text-md-on-surface-variant">当前模式没有更多推荐配对</p>
            <button onClick={handleEnd} className="primary-action">结束并查看结果</button>
          </div>
        </div>
      )}

      <div className="shrink-0 border-t border-md-outline-variant bg-md-surface-container-lowest/80 px-4 py-4 backdrop-blur-xl">
        <div className="mx-auto mb-3 max-w-4xl space-y-2">
          <div className="flex flex-wrap justify-center gap-1.5">
            {quickReasonTags.map((tag) => {
              const active = selectedTags.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setSelectedTags((current) => (active ? current.filter((item) => item !== tag) : [...current, tag]))}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                    active ? "bg-md-primary text-md-on-primary" : "bg-md-surface-container-high text-md-on-surface-variant hover:text-md-on-surface"
                  }`}
                >
                  {tag}
                </button>
              );
            })}
          </div>
          <input
            value={noteText}
            onChange={(event) => setNoteText(event.target.value)}
            placeholder="可选：记录这次判断的原因或疑虑"
            className="form-input min-h-9 py-2 text-xs"
          />
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <button onClick={() => handleResult("left_win")} disabled={paused || !currentPair} className="primary-action disabled:opacity-30">
            <ChevronLeft size={18} />
            左边更好 (A)
          </button>
          {competition.settings.allowDraw && (
            <button onClick={() => handleResult("draw")} disabled={paused || !currentPair} className="secondary-action disabled:opacity-30">差不多 (S)</button>
          )}
          {competition.settings.allowBothBad && (
            <button onClick={() => handleResult("both_bad")} disabled={paused || !currentPair} className="secondary-action disabled:opacity-30">都不好 (X)</button>
          )}
          <button onClick={() => handleResult("unsure")} disabled={paused || !currentPair} className="secondary-action disabled:opacity-30">不确定 (U)</button>
          <button onClick={() => handleResult("skip")} disabled={paused || !currentPair} className="secondary-action disabled:opacity-30">跳过 (空格)</button>
          <button onClick={() => handleResult("right_win")} disabled={paused || !currentPair} className="primary-action disabled:opacity-30">
            右边更好 (D)
            <ChevronRight size={18} />
          </button>
        </div>
        <div className="mt-2 flex justify-center">
          <button onClick={handleUndo} disabled={comparisons.length === 0} className="flex items-center gap-1 rounded-full px-3 py-1.5 text-xs text-md-outline transition-all hover:bg-md-primary-container/20 hover:text-md-primary disabled:opacity-30">
            <RotateCcw size={12} />
            撤销 (Ctrl+Z)
          </button>
        </div>
      </div>
    </div>
  );
}
