# Pairwise Studio - Agent 可执行开发计划书

## 0. 执行说明

本文档是给 Codex / Claude Code / 其他代码 Agent 直接执行的工程计划书。执行时按阶段推进, 不要跳过验收标准, 不要在 MVP 阶段主动引入云同步、账号系统、后端服务、AI API 或复杂统计模型。

执行策略:

1. 先完成稳定 MVP, 再做增强功能。
2. 每个阶段结束后运行构建、基础测试和手工验收。
3. 所有数据默认保存在浏览器本地, 必须优先保证导入导出可用。
4. 项目制是产品核心: 一个 Project 拥有一个同类型 Dataset, 一个 Project 内可创建多场 Competition。
5. 每场 Competition 都必须有独立的比较记录、排名结果和分析报告。

### 0.1 当前仓库状态基线

本计划书已不是空项目初始化文档。当前仓库已经具备以下产品骨架:

1. 已使用 Vite + React 19 + TypeScript + Tailwind CSS v4 + Dexie + Zustand + Recharts + JSZip。
2. 已实现 Material Design 3 风格的深色工作台界面, 包含 Sidebar、Header、AppShell 和页面级路由。
3. 已实现项目列表、项目概览、数据集管理、比赛列表、创建比赛、对战、结果、报告、设置页。
4. 已实现图片和文本数据导入、项目导入导出、示例项目、Elo 排名、智能配对、快捷键、撤销、暂停、报告图表和基础深度洞察。
5. 当前主要短板不在“有没有页面”, 而在产品成熟度: 信息架构还偏简单, 比赛流程缺少更细的人性化节奏, 数据集组织能力较弱, 视觉系统偏 Material 默认风格, 报告解释力和继续行动建议还可以加强。

后续 Agent 继续开发时, 必须先阅读当前代码实现, 不要重复执行“工程初始化”阶段。第 13 节的阶段 1-10 可视为历史 MVP 目标和回归检查清单, 新开发优先执行阶段 11 之后的成熟化任务。

## 1. 产品定义

产品名: Pairwise Studio

当前应用展示名统一为 Pairwise Studio。Sidebar、README、设置页、导出 manifest 和本文档均应使用该名称; `pairwise-studio` 可继续作为包名、数据库名和导出文件名前缀。

产品类型: 纯前端、本地优先、项目制成对比较排序与分析工具。

核心目标:

用户导入一组同类型候选项, 在项目内创建一场或多场比赛。每场比赛通过两两比较推断出排名, 并在比赛结束后生成包含排名、胜负、可信度和图表的分析报告。

成熟化目标:

Pairwise Studio 不只帮助用户“排出第一名”, 还要帮助用户更轻松地做高质量判断。产品应围绕以下闭环演进:

1. 收集候选项: 快速导入、整理、去重、标注、筛选。
2. 设计评估: 帮助用户明确评价维度、参赛范围、比较预算和盲测规则。
3. 高效判断: 在对战过程中降低认知负担, 控制疲劳, 提供明确进度和可撤销的安全感。
4. 理解结果: 让排名、可信度、争议点、标签偏好和下一步建议都能被非技术用户看懂。
5. 保全资产: 本地优先的前提下, 持续提醒备份, 让导入导出、迁移和恢复可信可靠。

典型使用场景:

1. 设计师比较 Logo、封面、海报、UI 方案。
2. 创作者比较标题、文案、角色设定、提示词结果。
3. 产品团队比较功能优先级、命名方案、视觉方向。
4. 个人用户比较收藏、素材、照片、候选方案。
5. 模型评测场景比较不同 model、prompt、batch 生成结果, 并通过 source 字段分析差异。

非目标:

- 不做后端。
- 不做账号系统。
- 不做多人实时协作。
- 不调用云端 AI。
- 不直接修改用户本地原文件。
- MVP 不实现复杂 Bradley-Terry 或 Bootstrap 置信区间。

## 2. 产品核心结构

```text
Project
  Dataset
    Item[]
  Competition[]
    CompetitionConfig
    ParticipantSnapshot
    Comparison[]
    RatingSnapshot[]
    CompetitionReport
```

核心规则:

1. 一个 Project 只有一个 Dataset。
2. 一个 Project 的 Dataset 必须是同一种 item 类型。
3. MVP 支持 item 类型: image, text。
4. 一个 Project 内可以创建多场 Competition。
5. 每场 Competition 可以选择该 Dataset 中的一部分或全部 item 参赛。
6. 每场 Competition 使用一个评价维度, 例如“整体最好”“最适合封面”“最有冲击力”。
7. 每场 Competition 结束后生成独立报告。
8. 历史 Competition 不应被后续 Dataset 增删破坏, 因此比赛创建时必须保存参赛快照。

产品体验原则:

1. 工作台优先: 首屏应直接呈现项目、数据和下一步操作, 不做营销式落地页。
2. 判断负担最小化: 对战页一次只强化一个判断问题, 不展示会干扰盲测的来源信息。
3. 渐进式复杂度: 新手默认用推荐配置开始, 高级用户可以展开设置比较预算、赛制、目标 Top K、盲测和标签筛选。
4. 可解释结果: 所有“可信度”“争议”“稳定性”“黑马”都必须有用户可理解的解释, 不只显示数值。
5. 本地安全感: 每个关键位置都要让用户知道数据保存在本地, 并提供可见、可验证的备份入口。
6. 可恢复操作: 删除、清空、结束比赛、覆盖式导入等高风险动作必须有确认; 对战判断必须支持撤销。
7. 面向批量工作: 数据集、比赛和报告页面要支持搜索、筛选、排序、批量操作和导出, 避免用户只能逐项处理。

## 3. 技术栈

当前仓库使用以下技术栈:

| 模块 | 技术 |
|---|---|
| 构建工具 | Vite |
| UI 框架 | React 19 |
| 类型系统 | TypeScript |
| 样式 | Tailwind CSS v4 + `@theme` token |
| 视觉语言 | Material Design 3 暗色工作台风格 |
| 本地数据库 | IndexedDB + Dexie.js |
| 状态管理 | Zustand |
| 图表 | Recharts |
| 导入导出 | JSZip |
| 文件下载 | FileSaver 或浏览器 Blob URL |
| 图标 | lucide-react |
| 测试 | Vitest |

当前开发命令:

```bash
npm install
npm run dev
npm run build
npm run test
npm run lint
```

如需从零新建同类项目, 使用以下初始化思路。当前仓库已经完成初始化, 后续 Agent 不应重复执行这些命令:

```bash
npm create vite@latest pairwise-studio -- --template react-ts
cd pairwise-studio
npm install
npm install dexie zustand recharts jszip file-saver lucide-react
npm install -D tailwindcss @tailwindcss/vite vitest @testing-library/react @testing-library/jest-dom jsdom
```

技术约束:

1. 继续保持纯前端和本地优先, 不引入后端作为核心依赖。
2. IndexedDB schema 变更必须显式升级 Dexie version, 并提供旧数据迁移策略。
3. 大图预览继续使用 object URL, 必须在组件卸载或列表刷新时释放。
4. 所有新增图表必须能在空数据、小样本、长名称、移动端窄屏下正常显示。
5. UI 新增组件应优先复用当前 token: `md-surface`、`md-primary`、`md-secondary`、`md-tertiary`、`md-outline`、`md-error`、`md-success`、`md-warning`。

## 4. 推荐目录结构

```text
src/
  app/
    App.tsx
    router.tsx

  pages/
    ProjectListPage.tsx
    ProjectOverviewPage.tsx
    DatasetPage.tsx
    CompetitionListPage.tsx
    CompetitionCreatePage.tsx
    CompetitionPlayPage.tsx
    CompetitionResultsPage.tsx
    CompetitionReportPage.tsx
    SettingsPage.tsx

  components/
    layout/
      AppShell.tsx
      Header.tsx
      Sidebar.tsx
    project/
      ProjectCard.tsx
      ProjectForm.tsx
    dataset/
      ItemGrid.tsx
      ItemCard.tsx
      ImageImporter.tsx
      TextImporter.tsx
      TagEditor.tsx
    competition/
      CompetitionCard.tsx
      CompetitionForm.tsx
      PairwiseArena.tsx
      MatchControls.tsx
      ProgressPanel.tsx
    report/
      RankingTable.tsx
      ScoreDistributionChart.tsx
      WinLossChart.tsx
      ConfidencePanel.tsx
      InsightPanel.tsx

  db/
    db.ts
    repositories/
      projectRepository.ts
      itemRepository.ts
      assetRepository.ts
      competitionRepository.ts
      comparisonRepository.ts
      reportRepository.ts

  logic/
    rating/
      elo.ts
    pairing/
      randomPairSelector.ts
      smartPairSelector.ts
    analytics/
      ranking.ts
      confidence.ts
      insights.ts
      reportBuilder.ts
    export/
      exportProject.ts
      importProject.ts
      exportReport.ts
      exportTopK.ts

  stores/
    projectStore.ts
    competitionStore.ts

  types/
    project.ts
    item.ts
    competition.ts
    comparison.ts
    report.ts

  utils/
    date.ts
    file.ts
    image.ts
    id.ts
    math.ts
```

## 5. 核心数据模型

### 5.1 Project

```ts
export type ItemType = "image" | "text";

export interface Project {
  id: string;
  name: string;
  description?: string;
  itemType: ItemType;
  createdAt: string;
  updatedAt: string;
  schemaVersion: number;
  lastExportedAt?: string;
}
```

### 5.2 DatasetItem

```ts
export interface DatasetItem {
  id: string;
  projectId: string;
  type: ItemType;

  name: string;
  content?: string;

  fileName?: string;
  fileSize?: number;
  mimeType?: string;
  width?: number;
  height?: number;
  assetId?: string;

  tags: string[];

  source?: {
    model?: string;
    prompt?: string;
    batch?: string;
    author?: string;
    note?: string;
  };

  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
}
```

### 5.3 AssetBlob

```ts
export interface AssetBlob {
  id: string;
  projectId: string;
  itemId: string;
  blob: Blob;
  mimeType: string;
  createdAt: string;
}
```

### 5.4 Competition

```ts
export type CompetitionStatus = "draft" | "running" | "paused" | "completed" | "archived";

export type CompetitionMode =
  | "elo_ladder"
  | "smart_sampling"
  | "single_elimination"
  | "round_robin"
  | "swiss";

export interface Competition {
  id: string;
  projectId: string;

  name: string;
  description?: string;
  mode: CompetitionMode;
  status: CompetitionStatus;

  dimension: string;
  participantItemIds: string[];

  participantSnapshot: ParticipantSnapshot[];

  settings: {
    targetTopK?: number;
    maxComparisons?: number;
    allowDraw: boolean;
    allowBothBad: boolean;
    blindMode: boolean;
    sessionSize: number;
  };

  createdAt: string;
  startedAt?: string;
  completedAt?: string;
}

export interface ParticipantSnapshot {
  itemId: string;
  name: string;
  type: ItemType;
  tags: string[];
  source?: DatasetItem["source"];
  assetId?: string;
  content?: string;
}
```

### 5.5 Comparison

```ts
export type ComparisonResult = "left_win" | "right_win" | "draw" | "both_bad" | "skip";

export interface Comparison {
  id: string;
  projectId: string;
  competitionId: string;

  leftItemId: string;
  rightItemId: string;
  result: ComparisonResult;

  durationMs?: number;
  createdAt: string;
}
```

### 5.6 RatingSnapshot

```ts
export interface RatingSnapshot {
  itemId: string;
  rank: number;
  rating: number;
  uncertainty: number;
  confidence: number;
  wins: number;
  losses: number;
  draws: number;
  skips: number;
  matches: number;
}
```

### 5.7 CompetitionReport

```ts
export interface CompetitionReport {
  id: string;
  projectId: string;
  competitionId: string;
  generatedAt: string;

  summary: {
    participantCount: number;
    comparisonCount: number;
    durationMinutes?: number;
    averageDecisionSeconds?: number;
    topKStability?: number;
  };

  rankings: RatingSnapshot[];

  insights: ReportInsight[];

  chartData: {
    scoreDistribution: Array<{ bucket: string; count: number }>;
    winLoss: Array<{ itemId: string; wins: number; losses: number; draws: number }>;
    confidence: Array<{ itemId: string; rank: number; confidence: number }>;
  };
}

export interface ReportInsight {
  type:
    | "stable_winner"
    | "controversial_item"
    | "dark_horse"
    | "low_confidence"
    | "elimination_candidate"
    | "tag_pattern";
  title: string;
  description: string;
  itemIds?: string[];
}
```

### 5.8 成熟化阶段建议扩展模型

以下模型不要求立即进入 MVP, 但后续增强应优先围绕它们扩展, 避免把 UI 状态散落在组件内部。

#### ProjectViewPreference

```ts
export interface ProjectViewPreference {
  projectId: string;
  datasetView: "grid" | "list" | "compact";
  sortBy: "createdAt" | "name" | "rating" | "confidence" | "matches";
  sortDirection: "asc" | "desc";
  activeTags: string[];
  searchQuery: string;
  updatedAt: string;
}
```

用途: 保存用户在数据集、比赛列表和报告中的视图偏好, 刷新后保持工作上下文。

#### CompetitionSession

```ts
export interface CompetitionSession {
  id: string;
  competitionId: string;
  startedAt: string;
  endedAt?: string;
  comparisonCount: number;
  averageDecisionSeconds?: number;
  fatigueLevel?: "low" | "medium" | "high";
  note?: string;
}
```

用途: 将长比赛拆成多个可恢复 session, 支持“休息提醒”“本轮完成度”“继续上次会话”和更准确的报告统计。

#### ComparisonNote

```ts
export interface ComparisonNote {
  id: string;
  comparisonId: string;
  competitionId: string;
  itemIds: string[];
  note: string;
  createdAt: string;
}
```

用途: 允许用户在关键判断上留下理由, 报告可引用这些理由解释争议项。

#### AppPreference

```ts
export interface AppPreference {
  key: "theme" | "density" | "defaultSessionSize" | "backupReminderDays";
  value: unknown;
  updatedAt: string;
}
```

用途: 支持浅色/深色、紧凑/舒适密度、默认比较轮次和备份提醒周期。

## 6. IndexedDB 表结构

使用 Dexie 定义以下表:

```ts
projects: "id, name, itemType, createdAt, updatedAt"
items: "id, projectId, type, name, createdAt, updatedAt, deletedAt"
assets: "id, projectId, itemId, createdAt"
competitions: "id, projectId, status, mode, createdAt, completedAt"
comparisons: "id, projectId, competitionId, createdAt"
reports: "id, projectId, competitionId, generatedAt"
settings: "key"
```

要求:

1. 所有 repository 函数必须返回 Promise。
2. 删除 Project 时, 应删除关联 items、assets、competitions、comparisons、reports。
3. 删除 DatasetItem 时优先软删除, 避免历史比赛损坏。
4. 历史报告读取 participantSnapshot, 不依赖当前 item 是否仍存在。

增强阶段建议新增表:

```ts
projectViewPreferences: "projectId, updatedAt"
competitionSessions: "id, competitionId, startedAt, endedAt"
comparisonNotes: "id, comparisonId, competitionId, createdAt"
appPreferences: "key, updatedAt"
```

迁移要求:

1. 新增表必须通过 `this.version(n).stores(...)` 升级, 不直接修改 version 1。
2. 迁移后必须保留旧项目、旧比赛、旧报告可读。
3. 新增 preference 表失败时不得阻断核心项目和比赛数据读取。
4. 导出格式需要同步增加可选字段, 导入旧 zip 时缺省为空。

## 7. MVP 功能范围

MVP 必须实现:

1. 创建、查看、删除 Project。
2. Project itemType 支持 image 和 text。
3. 图片导入: 多文件选择和拖拽。
4. 文本导入: 批量粘贴, 每行一个 item。
5. Dataset 管理: 网格展示、删除、标签编辑。
6. 创建 Competition。
7. MVP 赛制: elo_ladder。
8. 对战页: 每次展示两个 item。
9. 用户操作: 左胜、右胜、平局、都不好、跳过。
10. 快捷键: A/左箭头、D/右箭头、S、X、Space、Ctrl+Z。
11. 比较记录持久化。
12. Elo 实时排名。
13. 比赛暂停、继续、手动结束。
14. 比赛结束后生成 CompetitionReport。
15. 报告页包含排名表、分数分布图、胜负图、可信度列表、基础洞察。
16. 完整项目导出为 zip。
17. 完整项目导入并恢复。

MVP 不实现:

1. 后端。
2. 云同步。
3. 多人协作。
4. 音频和视频 item。
5. Bradley-Terry。
6. Bootstrap 置信区间。
7. AI 自动标注。
8. OCR。

当前仓库已经接近或覆盖上述 MVP 的大部分能力。后续新增功能不得破坏以下核心回归路径:

1. 创建 image project, 导入图片, 创建比赛, 完成多次对战, 生成报告, 导出项目。
2. 创建 text project, 批量粘贴文本, 创建比赛, 使用快捷键完成对战, 导出 CSV/Markdown。
3. 导出 `.pairwise-project.zip`, 清空本地数据后重新导入, 图片、比赛、比较记录、报告可恢复。
4. 在盲测模式下对战, 页面不得泄露文件名、标签或 source 信息。
5. 对战中撤销后, 排名和比较次数必须重新计算。

## 8. 赛制设计

### 8.1 MVP: Elo 积分排位赛

初始值:

```text
rating = 1500
uncertainty = 350
K = 32
```

结果处理:

| 用户选择 | 数据含义 | 计入排名 |
|---|---|---|
| left_win | 左侧胜 | 是 |
| right_win | 右侧胜 | 是 |
| draw | 平局 | 是 |
| both_bad | 两者表现差 | MVP 中按 draw 处理, 但记录 result 为 both_bad |
| skip | 跳过 | 不更新 rating, 仅记录 |

Elo 公式:

```ts
const expectedA = 1 / (1 + Math.pow(10, (ratingB - ratingA) / 400));
const expectedB = 1 - expectedA;

newRatingA = ratingA + K * (scoreA - expectedA);
newRatingB = ratingB + K * (scoreB - expectedB);
```

score 取值:

```text
A win: scoreA = 1, scoreB = 0
B win: scoreA = 0, scoreB = 1
draw: scoreA = 0.5, scoreB = 0.5
```

### 8.2 配对策略

MVP 使用简单智能配对, 不做随机配对。

优先级:

1. 比较次数少的 item 优先。
2. rating 接近的 item 优先。
3. targetTopK 边界附近的 item 优先。
4. 最近没有出现过的 item 优先。
5. 已经比较过的 pair 降低优先级。

伪代码:

```ts
function selectNextPair(items, comparisons, ratings, targetTopK) {
  const candidatePairs = generateCandidatePairs(items);
  const seenPairs = buildSeenPairMap(comparisons);

  return candidatePairs
    .map(pair => ({
      pair,
      score:
        underComparedScore(pair) * 0.35 +
        ratingClosenessScore(pair, ratings) * 0.30 +
        topKBoundaryScore(pair, ratings, targetTopK) * 0.20 +
        freshnessScore(pair, comparisons) * 0.15 -
        repeatedPairPenalty(pair, seenPairs)
    }))
    .sort((a, b) => b.score - a.score)[0].pair;
}
```

### 8.3 后续赛制

增强阶段再实现:

1. smart_sampling: 更严格的主动采样赛。
2. single_elimination: 快速淘汰赛。
3. round_robin: 完全循环赛, 适合小样本。
4. swiss: 瑞士轮, 适合中等样本。

## 9. 可信度估算

MVP 使用启发式 confidence, 范围 0 到 100。

建议公式:

```text
confidence =
  matchCountFactor * 0.35 +
  ratingGapFactor * 0.25 +
  consistencyFactor * 0.25 +
  coverageFactor * 0.15
```

各因子:

1. matchCountFactor: matches / recommendedMatches, 上限 100。
2. ratingGapFactor: 与相邻排名 item 的分差越大, 可信度越高。
3. consistencyFactor: 胜负是否符合 rating 预期, 例如频繁输给低分 item 会降低可信度。
4. coverageFactor: 是否和不同分段 item 有过比较。

展示规则:

| confidence | 状态 |
|---:|---|
| 0-39 | 低可信 |
| 40-69 | 中等可信 |
| 70-89 | 较可信 |
| 90-100 | 高可信 |

## 10. 页面实现要求

### 10.1 ProjectListPage

功能:

1. 展示所有 Project。
2. 创建 Project。
3. 导入 Project。
4. 删除 Project。
5. 显示 lastExportedAt, 如果从未导出则显示备份提醒。

验收:

1. 刷新页面后项目仍存在。
2. 删除项目后关联数据被清理。
3. 导入的项目能显示在列表中。

### 10.2 ProjectOverviewPage

功能:

1. 展示项目信息。
2. 展示 Dataset 概况: item 数量、类型、标签数量。
3. 展示 Competition 概况: 草稿、进行中、已完成数量。
4. 提供入口: 管理数据集、创建比赛、查看比赛、导出项目。

### 10.3 DatasetPage

功能:

1. 图片项目显示图片网格。
2. 文本项目显示文本卡片列表。
3. 支持导入 item。
4. 支持删除 item。
5. 支持编辑 name 和 tags。
6. 图片支持懒加载和缩略图展示。

验收:

1. 导入 50 张图片后页面不卡死。
2. 刷新后图片仍能显示。
3. 删除 item 不影响历史比赛报告。

### 10.4 CompetitionCreatePage

功能:

1. 输入比赛名称。
2. 输入评价维度。
3. 选择赛制, MVP 默认 elo_ladder。
4. 选择参赛 item, 默认全选。
5. 设置 maxComparisons、targetTopK、sessionSize。
6. 设置 allowDraw、allowBothBad、blindMode。

验收:

1. 少于 2 个参赛 item 不允许创建比赛。
2. 创建比赛时生成 participantSnapshot。
3. 创建成功后进入对战页。

### 10.5 CompetitionPlayPage

功能:

1. 展示左侧 item 和右侧 item。
2. 显示比赛进度、已比较次数、当前 Top K 稳定度。
3. 支持按钮和快捷键。
4. 支持暂停。
5. 支持撤销上一条 comparison。
6. 达到 maxComparisons 后提示结束比赛。
7. 用户可手动结束比赛并生成报告。

快捷键:

| 操作 | 快捷键 |
|---|---|
| 左边更好 | A 或 ArrowLeft |
| 右边更好 | D 或 ArrowRight |
| 差不多 | S |
| 都不好 | X |
| 跳过 | Space |
| 撤销 | Ctrl+Z |

验收:

1. 每次选择后 comparison 持久化。
2. 刷新后比赛可继续。
3. 撤销后排名重新计算。
4. 盲测模式下隐藏文件名、标签、source。

### 10.6 CompetitionResultsPage

功能:

1. 展示实时或最终排名。
2. 排名字段: rank、preview、name、rating、confidence、W-L-D、matches。
3. 支持按 rating、confidence、matches 排序。
4. 支持导出 ranking.csv。
5. 图片项目支持导出 Top K 图片 zip。

### 10.7 CompetitionReportPage

功能:

1. 展示比赛基础统计。
2. 展示排名表。
3. 展示分数分布图。
4. 展示胜负统计图。
5. 展示低可信 item 列表。
6. 展示基础洞察。
7. 支持导出 Markdown 报告。

报告至少包含:

1. 比赛名称。
2. 项目名称。
3. 数据类型。
4. 赛制。
5. 评价维度。
6. 参赛数量。
7. 比较次数。
8. 开始和结束时间。
9. 最终排名。
10. Top K。
11. 低可信 item。
12. 争议 item。
13. 淘汰候选。

### 10.8 跨页面成熟化要求

这些要求用于增强产品功能、人性化交互和页面美观度, 优先级高于新增复杂统计模型。

#### 全局导航和信息架构

功能:

1. Sidebar 从单一“项目”入口扩展为“项目”“最近比赛”“报告库”“设置”。
2. Header 显示面包屑, 例如 `项目 / 数据集 / 比赛名称 / 报告`, 支持快速回到项目概览。
3. 增加 Command Palette, 支持搜索项目、跳转页面、导入、导出、创建比赛、继续未完成比赛。
4. 最近访问项目和最近比赛应在 ProjectListPage 或 Sidebar 中可见。
5. 空状态不只显示“暂无”, 必须给出下一步主操作, 例如“导入图片”“创建文本项目”“加载示例项目”。

验收:

1. 用户从任意页面最多 2 次点击可回到项目概览。
2. 用户可以从全局入口继续最近一场未完成比赛。
3. 空项目、空数据集、空比赛、空报告都有明确主按钮。

#### 数据集组织能力

功能:

1. DatasetPage 支持搜索、按名称/创建时间/标签/文件大小排序。
2. 支持标签筛选和多选批量打标签、批量删除。
3. 图片项目支持列表视图、网格视图、紧凑视图切换。
4. 支持重复项提示: 图片按 fileName + fileSize 初筛, 文本按标准化 content 初筛。
5. 支持 source 编辑面板, 用于记录 model、prompt、batch、author、note。
6. 支持导入前预览, 展示即将导入数量、跳过数量、疑似重复数量。

验收:

1. 100 个 item 下搜索和筛选无明显卡顿。
2. 批量删除必须二次确认, 并说明历史比赛报告不会被破坏。
3. source 字段在非盲测场景可用于报告分析, 盲测场景不显示。

#### 创建比赛向导

功能:

1. CompetitionCreatePage 改为 3 步向导: 基本信息、参赛范围、比赛设置。
2. 评价维度提供预设、最近使用、项目内常用维度和自定义输入。
3. 根据 item 数自动推荐 maxComparisons、targetTopK、sessionSize。
4. 当用户选择尚未实现的赛制时, 页面必须清晰标注“增强阶段可用”, MVP 不应创建无法执行的比赛。
5. 参赛选择支持按标签、搜索结果、全部/反选快速选择。
6. 创建前展示摘要: 参赛数量、预计比较次数、盲测状态、允许平局/都不好。

验收:

1. 少于 2 个 item 时展示可执行引导: 返回导入数据或加载示例项目。
2. 选择未实现赛制不会进入无法运行的对战页。
3. 推荐配置可被用户覆盖, 覆盖后仍校验边界。

#### 对战体验

功能:

1. 对战页增加 session 节奏: 本轮目标、已完成、本轮剩余、建议休息点。
2. 增加“我不确定”结果, MVP 可按 skip 处理, 但单独记录用于报告识别模糊判断。
3. 增加短备注能力, 允许用户对某次比较记录理由。
4. 增加图片缩放、适应宽度、适应高度、1:1 查看。
5. 文本对战支持字体大小调节、重点差异高亮和长文本折叠。
6. 增加判断反馈动效: 选择后短暂高亮胜出方, 但不能拖慢连续键盘操作。
7. 增加结束比赛确认弹窗, 展示当前可信度和继续比较的潜在收益。

验收:

1. 连续键盘操作不能因为动画导致漏记或重复记。
2. 结束比赛前用户能看到“现在结束”的后果。
3. 图片和文本在移动端不互相挤压, 控制区始终可触达。

#### 结果和报告

功能:

1. ResultsPage 增加排名变化趋势、置信度解释、Top K 稳定性状态。
2. ReportPage 增加“结论摘要”“建议继续比较哪些项”“可以淘汰哪些项”“需要人工复核哪些项”。
3. 图表增加可读说明, 避免只给柱状图和雷达图。
4. 报告支持导出 Markdown、CSV、JSON, 图片项目继续支持 Top K 图片 zip。
5. 报告库支持按项目、维度、时间筛选历史报告。
6. 报告中的洞察必须引用具体证据: 比较次数、胜负记录、分差、可信度、标签/source 分组。

验收:

1. 小样本报告不夸大结论, 必须提示可信度不足。
2. Markdown 导出包含结论、数据表、洞察和下一步建议。
3. 用户可以从报告回到比赛继续追加比较, 追加后生成新版报告或覆盖旧报告前确认。

## 11. 分析报告生成规则

### 11.1 基础统计

从 Competition 和 Comparison 计算:

1. participantCount。
2. comparisonCount。
3. win/draw/skip/both_bad 数量。
4. durationMinutes。
5. averageDecisionSeconds。
6. topKStability。

### 11.2 稳定冠军

条件:

1. 当前 rank = 1。
2. confidence >= 80。
3. wins >= losses * 3。
4. matches >= 推荐比较次数的 60%。

### 11.3 低可信 item

条件:

1. confidence < 50。
2. 或 matches 少于推荐次数。
3. 或与相邻 item rating 差距过小。

### 11.4 争议 item

条件:

1. 赢过高 rating item, 也输给过低 rating item。
2. 或 rating 波动较大。
3. 或 confidence 低但排名靠前。

### 11.5 淘汰候选

条件:

1. 排名位于后 20%。
2. confidence >= 60。
3. wins 明显少于 losses。

### 11.6 下一步建议生成

报告必须从“描述结果”升级为“指导下一步行动”。建议生成规则:

1. 如果 Top K 边界附近 item 的 rating 差距小于 30, 建议继续比较边界附近项。
2. 如果某个 item matches 少于推荐比较次数的 50%, 建议补充该 item 的比较。
3. 如果争议项排名靠前但 confidence < 60, 建议人工复核或增加盲测比较。
4. 如果标签或 source 分组均值差异明显, 建议生成分组分析段落。
5. 如果所有 item confidence 普遍低, 报告结论必须降级为“初步结果”, 不使用“稳定冠军”等强表述。

输出格式:

```ts
export interface ReportRecommendation {
  type: "continue_comparing" | "review_item" | "eliminate" | "inspect_group" | "backup";
  title: string;
  description: string;
  itemIds?: string[];
  priority: "low" | "medium" | "high";
}
```

### 11.7 人性化解释规则

1. 不直接把算法名作为主要解释, 应先解释用户能理解的现象, 再展示数值证据。
2. “可信度低”必须说明原因, 例如比较次数少、分差小、胜负不一致、覆盖不足。
3. “黑马”必须避免夸大, 应描述为“可能被低估, 需要追加比较验证”。
4. “淘汰候选”必须避免绝对化, 应描述为“如需缩减名单, 可优先复核这些项”。
5. 报告中所有结论都应能回溯到 `rankings`、`comparisons` 或 `participantSnapshot`。

## 12. 导入导出要求

### 12.1 完整项目导出

导出格式: `.pairwise-project.zip`

zip 内部结构:

```text
manifest.json
project.json
items.json
competitions.json
comparisons.json
reports.json
assets/
  <assetId>.png
  <assetId>.jpg
```

manifest.json:

```ts
export interface ExportManifest {
  appName: "Pairwise Studio";
  schemaVersion: number;
  exportedAt: string;
  projectId: string;
  projectName: string;
  itemType: ItemType;
}
```

要求:

1. 导出必须包含 assets。
2. 导出后更新 project.lastExportedAt。
3. 导出文件名建议: `pairwise-<project-name>-<date>.pairwise-project.zip`。

### 12.2 完整项目导入

导入流程:

1. 用户选择 zip。
2. 校验 manifest.json。
3. 校验 schemaVersion。
4. 读取 project、items、competitions、comparisons、reports、assets。
5. 如 projectId 已存在, 生成新 id 或询问覆盖。MVP 直接生成新 id, 避免覆盖。
6. 重写所有 projectId 关联字段。
7. assets 重新写入 IndexedDB。
8. 导入完成后进入项目详情。

验收:

1. 清空 IndexedDB 后导入备份可以恢复项目。
2. 图片、比赛、比较记录、报告都能恢复。
3. 导入同一个备份两次不会互相覆盖。

### 12.3 其他导出

MVP 支持:

1. ranking.csv。
2. report.md。
3. Top K 图片 zip。

Top K 图片导出命名:

```text
001_<original-file-name>
002_<original-file-name>
003_<original-file-name>
```

### 12.4 成熟化导入导出要求

功能:

1. 导出前展示备份摘要: 项目名、item 数、图片资产数、比赛数、报告数、预计文件大小。
2. 导入前展示解析结果, 明确是新建项目、重命名项目, 还是因 schema 不兼容无法导入。
3. 支持导出报告包: `report.md`、`ranking.csv`、`insights.json`、Top K assets。
4. 支持导出轻量项目: 不含图片原始 Blob, 只含结构化数据和报告, 用于分享分析结果。
5. 导入失败时必须保留已有本地数据, 不允许半导入污染现有项目。
6. manifest 增加 `appVersion`、`exportFormatVersion`、`assetCount`、`checksum` 可选字段。

验收:

1. 导入损坏 zip 时显示可理解错误, 不出现空白页。
2. 导入旧 schema zip 时可以恢复 MVP 字段, 新字段使用默认值。
3. 导出后 ProjectListPage 和 ProjectOverviewPage 的备份状态立即更新。
4. 大项目导出过程中显示进度或至少显示“正在打包”状态。

## 13. 实现阶段和任务清单

### 阶段 1: 工程初始化

任务:

1. 创建 Vite React TS 项目。
2. 安装依赖。
3. 配置 Tailwind。
4. 配置 ESLint 和基础 npm scripts。
5. 建立目录结构。
6. 创建基础路由和 AppShell。

验收:

```bash
npm install
npm run dev
npm run build
```

页面能打开, build 无错误。

### 阶段 2: 类型和数据库

任务:

1. 定义 Project、DatasetItem、AssetBlob、Competition、Comparison、RatingSnapshot、CompetitionReport 类型。
2. 实现 Dexie db。
3. 实现 repositories。
4. 写基础单元测试。

验收:

1. 可以创建 Project。
2. 可以查询 Project。
3. 可以删除 Project。
4. IndexedDB 中表结构正确。

### 阶段 3: Project 管理

任务:

1. 实现 ProjectListPage。
2. 实现 ProjectForm。
3. 实现 ProjectCard。
4. 实现 ProjectOverviewPage。
5. 删除项目时级联删除关联数据。

验收:

1. 创建 image project 和 text project。
2. 刷新后仍存在。
3. 删除项目后列表更新。

### 阶段 4: Dataset 管理

任务:

1. 实现 DatasetPage。
2. 实现 ImageImporter。
3. 实现 TextImporter。
4. 图片 Blob 写入 assets 表。
5. 图片预览从 assets 表读取。
6. 实现 ItemGrid、ItemCard、TagEditor。

验收:

1. 图片项目导入多张图片。
2. 文本项目批量导入多条文本。
3. 刷新后图片和文本仍可查看。
4. 可以编辑 tags。

### 阶段 5: Competition 创建

任务:

1. 实现 CompetitionListPage。
2. 实现 CompetitionCreatePage。
3. 实现 CompetitionForm。
4. 创建比赛时保存 participantItemIds 和 participantSnapshot。
5. 初始 status 为 draft 或 running。

验收:

1. 可以基于项目数据集创建比赛。
2. 少于 2 个参赛 item 不允许创建。
3. 进入对战页时能读取参赛 item。

### 阶段 6: 对战流程

任务:

1. 实现 PairwiseArena。
2. 实现 selectNextPair。
3. 实现 MatchControls。
4. 实现快捷键。
5. 实现 comparison 持久化。
6. 实现暂停、继续、撤销。

验收:

1. 用户可连续完成 20 次比较。
2. 每次比较后下一组 pair 更新。
3. 刷新页面后可以继续。
4. Ctrl+Z 可撤销上一条。

### 阶段 7: Elo 排名

任务:

1. 实现 elo.ts。
2. 根据 comparisons 从初始状态重算所有 rating。
3. 实现 computeRankings。
4. 实现 confidence.ts。
5. 在对战页和结果页显示实时排名摘要。

验收:

1. 胜者 rating 上升。
2. 败者 rating 下降。
3. 平局 rating 小幅调整。
4. 撤销后排名能回滚。
5. ranking 按 rating 排序。

### 阶段 8: 比赛结束和报告

任务:

1. 实现结束比赛。
2. 生成 CompetitionReport。
3. 实现 CompetitionResultsPage。
4. 实现 CompetitionReportPage。
5. 添加 Recharts 图表。
6. 实现基础洞察生成。

验收:

1. 点击结束后 status = completed。
2. 生成 reports 记录。
3. 报告页面刷新后仍存在。
4. 图表正常显示。

### 阶段 9: 导出和导入

任务:

1. 实现 exportProject。
2. 实现 importProject。
3. 实现 exportReportMarkdown。
4. 实现 exportRankingCsv。
5. 实现 exportTopKImages。

验收:

1. 完整项目可导出 zip。
2. 清空本地数据后可以导入 zip 恢复。
3. 导入恢复后图片、比赛和报告可查看。
4. ranking.csv 可打开。
5. report.md 内容完整。

### 阶段 10: 打磨和稳定性

任务:

1. 增加空状态页面。
2. 增加错误提示。
3. 增加备份提醒。
4. 优化图片懒加载。
5. 增加基础测试。
6. 修复 build 警告。

验收:

1. npm run build 通过。
2. 常用流程无阻断错误。
3. 导入导出流程稳定。

### 阶段 11: 产品现状校准和技术债整理

任务:

1. 对照当前代码和本计划书, 标记已完成、部分完成、未完成能力。
2. 统一产品命名: 用户可见品牌使用 Pairwise Studio。
3. 检查 CompetitionMode 中未实现赛制是否会被用户创建, 未实现项必须禁用或标注增强阶段。
4. 为 ProjectList、Dataset、Competition、Report 核心流程补充 smoke test。
5. 清理重复的导出 CSV/Markdown 逻辑, 抽到 `logic/export`。
6. 检查 object URL 生命周期, 修复潜在内存泄漏。

验收:

1. README、计划书、页面品牌名一致。
2. 用户无法进入无法执行的赛制流程。
3. npm run build、npm run test、npm run lint 通过或记录明确待修复项。

### 阶段 12: 全局导航和工作台体验

任务:

1. 扩展 Sidebar: 项目、最近比赛、报告库、设置。
2. Header 增加项目面包屑和当前页面上下文。
3. 新增最近项目/最近比赛数据读取逻辑, 优先基于 createdAt、startedAt、updatedAt。
4. 新增 Command Palette, 支持键盘打开、搜索和跳转。
5. 统一空状态组件, 每个空状态提供主操作和次操作。

验收:

1. 任意项目内页面能通过面包屑回到项目概览。
2. 用户可以从全局入口继续最近的 running/paused 比赛。
3. 空项目、空数据集、空比赛都有明确下一步。

### 阶段 13: 数据集管理增强

任务:

1. DatasetPage 增加搜索、标签筛选、排序。
2. 增加网格/列表/紧凑视图切换, 保存到 ProjectViewPreference。
3. 增加批量选择、批量标签、批量软删除。
4. 增加导入前预览和重复项提示。
5. 增加 source 编辑面板。
6. 图片卡片增加预览尺寸稳定策略, 避免加载时布局跳动。

验收:

1. 100 个 item 下搜索、筛选、切换视图响应流畅。
2. 批量删除不会影响历史比赛报告。
3. source 字段能进入 participantSnapshot, 并在盲测模式隐藏。

### 阶段 14: 创建比赛向导

任务:

1. 将 CompetitionCreatePage 拆分为向导式步骤。
2. 增加维度预设、最近维度、自定义维度。
3. 根据 item 数和 targetTopK 推荐比较次数。
4. 按标签和搜索结果选择参赛 item。
5. 禁用未实现赛制, 或显示清晰的“增强阶段”说明。
6. 创建前展示配置摘要。

验收:

1. 新手可不理解算法也能完成比赛创建。
2. 高级用户能覆盖推荐配置。
3. 创建出的 competition 与 participantSnapshot 完整一致。

### 阶段 15: 对战体验和判断质量

任务:

1. 引入 CompetitionSession, 将长比赛拆成多个 session。
2. 增加本轮进度、休息提醒、平均决策时间。
3. 增加“我不确定”和短备注。
4. 图片对战增加缩放、适应宽度/高度、1:1 查看。
5. 文本对战增加字体大小、长文本折叠。
6. 结束比赛前增加结果可信度确认弹窗。
7. 优化移动端对战布局。

验收:

1. 快捷键连续输入准确记录, 无重复提交。
2. 用户结束比赛前能理解当前结果是否足够可信。
3. session 信息能在报告中体现。

### 阶段 16: 报告解释力升级

任务:

1. 增加 ReportRecommendation。
2. 报告顶部增加结论摘要和下一步建议。
3. 为低可信、争议、黑马、淘汰候选补充证据字段。
4. 增加 Top K 边界分析。
5. 增加标签/source 分组分析。
6. 报告支持版本化: 追加比较后可生成新版报告。

验收:

1. 小样本报告不会输出过强结论。
2. 每条洞察都能指出对应 item 和数据证据。
3. 用户能从报告直接返回继续比较。

### 阶段 17: 视觉系统和可访问性

任务:

1. 梳理 Material Design 3 token, 减少过度圆角和过多嵌套卡片。
2. 增加浅色主题或至少预留 theme preference。
3. 增加 density 设置: comfortable、compact。
4. 检查按钮、图表、标签、表格在移动端是否溢出。
5. 为 icon-only 按钮增加 title 或 aria-label。
6. 检查键盘焦点样式和 tab 顺序。
7. 图表颜色避免只靠颜色表达状态, 必须有标签或说明。

验收:

1. 桌面和移动端主要页面无文字重叠。
2. 仅键盘可完成项目创建、导入后导航、对战操作。
3. 图表和状态标签在色弱场景仍可辨认。

### 阶段 18: 导入导出可信化

任务:

1. 导出前展示备份摘要。
2. 导入前展示 manifest 解析结果。
3. 增加导入事务保护, 失败不污染现有数据。
4. 增加 schemaVersion 和 exportFormatVersion 兼容策略。
5. 增加轻量报告包导出。
6. 增加设置页备份提醒周期。

验收:

1. 损坏 zip 不会破坏本地数据库。
2. 旧格式备份可导入并自动补齐新字段。
3. 用户可以清楚知道最近一次备份时间和风险状态。

## 14. 测试清单

### 14.1 项目测试

1. 创建 image project。
2. 创建 text project。
3. 删除 project。
4. 导入 project。
5. 导出 project。

### 14.2 Dataset 测试

1. 导入 1 张图片。
2. 导入 100 张图片。
3. 导入 10 条文本。
4. 删除 item。
5. 编辑 tag。
6. 刷新后检查持久化。

### 14.3 Competition 测试

1. 创建比赛。
2. 选择全部 item。
3. 选择部分 item。
4. 完成 30 次比较。
5. 暂停比赛。
6. 继续比赛。
7. 撤销比较。
8. 结束比赛。

### 14.4 Report 测试

1. 报告生成。
2. 排名表显示。
3. 图表显示。
4. 低可信 item 显示。
5. Markdown 导出。
6. CSV 导出。

### 14.5 导入导出测试

1. 导出完整项目。
2. 清空 IndexedDB。
3. 导入项目。
4. 检查项目、items、assets、competitions、comparisons、reports 是否恢复。
5. 再次导入同一项目, 确认不会覆盖原项目。

### 14.6 成熟化回归测试

1. 未实现赛制不可创建可运行比赛, 或有明确禁用说明。
2. 空状态主操作可用: 空项目、空数据集、空比赛、空报告。
3. 数据集搜索、标签筛选、排序、批量选择可组合使用。
4. 创建比赛向导中返回上一步不会丢失已填信息。
5. 对战页连续按快捷键 20 次不会重复记或漏记。
6. 盲测模式下截图检查不显示文件名、标签、source。
7. 长文本、长文件名、窄屏移动端不发生按钮文字溢出。
8. 报告洞察在低样本时显示谨慎表述。
9. 导入损坏 zip 时显示错误且现有项目不变。
10. 设置页清空数据必须二次确认。

### 14.7 视觉和可访问性测试

1. 使用桌面宽度 1440px、平板宽度 768px、手机宽度 390px 检查核心页面。
2. 检查 ProjectListPage、DatasetPage、CompetitionPlayPage、CompetitionReportPage 无文本重叠。
3. 仅使用键盘完成: 打开项目、开始比赛、左胜/右胜/撤销、结束比赛。
4. 所有 icon-only 按钮有 title 或 aria-label。
5. 图表有标题、图例或文字解释, 不只依赖颜色。
6. focus ring 在深色背景上可见。

## 15. UI 设计约束

1. 界面应以工作台风格为主, 不做游戏化过重的视觉。
2. 对战页必须让两侧 item 占据主要视觉空间。
3. 所有危险操作需要二次确认。
4. 数据导出按钮应在 ProjectListPage 和 ProjectOverviewPage 都可见。
5. 本地存储风险需要在设置页和项目列表页提示。
6. 盲测模式下不得显示文件名、标签、source。
7. 图片预览应使用 object URL, 但 object URL 不得作为持久化数据。

视觉设计方向:

1. 当前 Material Design 3 暗色基调可以保留, 但页面应从“圆角卡片堆叠”升级为更清晰的工作台层级。
2. 页面区块优先使用完整宽度的工作区和分隔线, 不要在卡片里再嵌套大量卡片。
3. 卡片圆角建议控制在 16px-24px, 小控件和表格行使用 8px-12px, 避免所有元素都 `rounded-3xl` 导致信息密度下降。
4. 主操作按钮使用 primary, 次操作使用 secondary/tertiary, 危险操作使用 error; 同一页面不应出现多个同等视觉权重的主按钮。
5. 图标按钮必须有 hover、focus、disabled 状态, 并提供 title 或 aria-label。
6. 图表区域使用低噪声背景, 网格线和坐标轴降低对比度, 重点数据使用 primary/tertiary/success/warning/error 区分。
7. 列表和表格应优先支持扫描: 固定关键列宽、数字右对齐、长名称截断并提供 title。
8. 空状态要克制, 使用一个图标、一个短句、一个主按钮即可, 不写大段说明。
9. 对战页要减少装饰, 让候选项、比较问题、判断按钮和进度成为唯一视觉中心。
10. 报告页可以更丰富, 但必须以“结论摘要 -> 证据图表 -> 排名详情 -> 建议行动”的顺序组织。

交互设计方向:

1. 新手路径: 创建项目 -> 导入数据 -> 创建比赛 -> 开始对战 -> 查看报告, 每一步都要有明确下一步。
2. 专业路径: 支持搜索、筛选、批量、快捷键、导出和设置偏好。
3. 长任务要可暂停和可恢复, 尤其是图片对战和大数据集导入。
4. 用户做出高成本动作前, 弹窗应说明会影响什么、不影响什么、是否可恢复。
5. 对战快捷键提示可以放在按钮中或底部状态栏, 但不要抢占候选项区域。
6. 所有“生成中”“导入中”“导出中”都要有明确 loading 状态, 防止用户重复点击。
7. 错误提示要写成人能理解的行动建议, 例如“该备份文件缺少 manifest.json, 请确认选择的是 .pairwise-project.zip”。

响应式要求:

1. 桌面端优先显示侧边导航和多列内容。
2. 平板端允许两列布局, 但对战页仍保持左右对比或上下对比的清晰关系。
3. 手机端 Sidebar 应收起, 对战页候选项可上下排列, 控制区固定在底部。
4. 表格在窄屏下必须横向滚动或切换为列表, 不允许挤压到不可读。
5. 按钮文字不得溢出容器; 长文案按钮在移动端可换行或改用短标签。

## 16. 后续增强路线

后续路线按用户价值排序, 不按技术炫技排序。优先让现有图片和文本工作流更顺畅, 再扩展赛制、统计模型和 item 类型。

阶段 A: 工作流成熟化

1. 全局最近项目、最近比赛、报告库。
2. Command Palette 和更完整的键盘操作。
3. 数据集搜索、筛选、排序、批量操作。
4. 创建比赛向导和智能推荐配置。
5. 对战 session、休息提醒、不确定判断、比较备注。
6. 备份摘要、导入预检、损坏文件友好错误。

阶段 B: 报告解释力

1. Top K 稳定性曲线。
2. 胜负矩阵。
3. 排名变化曲线。
4. 争议项排行。
5. 黑马项分析。
6. 标签偏好分析。
7. source 分析, 用于 model、prompt、batch 对比。
8. 下一步建议: 继续比较、人工复核、淘汰候选、分组复盘。
9. 报告版本化和追加比较后的差异对比。

阶段 C: 多赛制

1. smart_sampling 升级版: 主动选择信息量最高的配对。
2. single_elimination: 快速淘汰赛, 适合只找冠军。
3. round_robin: 完全循环赛, 适合小样本。
4. swiss: 瑞士轮, 适合中等样本。
5. Top K search: 只优化前 K 名, 减少不必要比较。
6. Batch review: 一轮展示多个 pair, 适合熟练用户快速判断。

阶段 D: 更强统计模型

1. Bradley-Terry。
2. Bootstrap 置信区间。
3. TrueSkill 或 Glicko 风格的不确定性建模。
4. 排名稳定性模拟。
5. 继续比较收益估算。
6. 异常判断检测, 识别疲劳、误按或前后标准漂移。

阶段 E: 扩展 item 类型

1. color: 调色板、主题色、色卡对比。
2. audio: 音频片段对比, 需要波形、播放控制和音量标准化。
3. video: 短视频对比, 需要播放同步和截图预览。
4. generic file: 任意文件元数据对比, 不直接解析敏感内容。
5. URL/link: 网页或外部资源引用, 需要离线不可用提示。

阶段 F: 本地高级能力

1. PWA 离线安装。
2. 本地多项目归档和压缩备份。
3. 可选 File System Access API, 让高级用户选择本地备份目录。
4. Web Worker 处理大项目导入导出、缩略图生成和统计计算。
5. 本地-only AI 增强作为远期可选项, 不接入云端 AI API。

## 17. 交付标准

MVP 完成时, 应满足以下标准:

1. 用户可以创建图片或文本项目。
2. 用户可以向项目导入一组同类型数据。
3. 用户可以在项目内创建多场比赛。
4. 用户可以完成成对比较。
5. 系统可以生成实时 Elo 排名。
6. 用户可以结束比赛。
7. 每场比赛结束后都有独立分析报告。
8. 用户可以导出完整项目备份。
9. 用户可以导入完整项目备份并恢复数据。
10. npm run build 通过。
11. 无明显阻断性 UI 错误。

成熟化版本完成时, 还应满足以下标准:

1. 用户能从最近项目或最近比赛快速恢复工作。
2. 数据集支持搜索、筛选、排序和批量操作。
3. 创建比赛流程对新手友好, 默认配置合理, 高级配置可展开。
4. 未实现赛制不会误导用户进入不可用流程。
5. 对战页支持长比赛分 session、休息提醒、缩放/长文本阅读优化。
6. 报告能给出可解释结论和下一步建议, 而不只是图表集合。
7. 导入导出流程有预检、进度、错误恢复和备份风险提示。
8. 桌面、平板、手机核心页面无明显布局破裂。
9. 键盘用户可以完成核心对战流程。
10. 新增功能都有对应的回归测试或手工验收清单。

## 18. 可直接给 Agent 的继续开发提示词

### 18.1 当前仓库继续开发提示词

```text
你要继续开发当前仓库中的 Pairwise Studio。

当前项目已经不是空项目。它已经使用 Vite + React 19 + TypeScript + Tailwind CSS v4 + Dexie + Zustand + Recharts + JSZip, 并已经实现项目列表、项目概览、数据集管理、比赛列表、创建比赛、对战、结果、报告、设置、项目导入导出、Elo 排名、智能配对和 Material Design 3 暗色工作台界面。

你的任务不是重新初始化项目, 而是在现有实现上做产品成熟化。开发前必须先阅读:
1. Pairwise_Studio_Agent_Development_Plan.md
2. README.md
3. src/pages/*
4. src/types/*
5. src/db/db.ts
6. src/logic/rating/elo.ts
7. src/logic/pairing/smartPairSelector.ts
8. src/logic/analytics/*
9. src/logic/export/*

优先目标:
1. 修正当前产品与计划书不一致的地方, 特别是未实现赛制不应误导用户。
2. 增强全局导航、空状态、最近项目/最近比赛和报告库。
3. 增强 DatasetPage: 搜索、筛选、排序、批量操作、source 编辑。
4. 将 CompetitionCreatePage 升级为向导式创建流程, 增加推荐配置。
5. 增强 CompetitionPlayPage: session、休息提醒、不确定判断、备注、图片缩放、长文本阅读优化。
6. 增强 CompetitionReportPage: 结论摘要、下一步建议、证据化洞察、Top K 边界分析。
7. 强化导入导出: 预检、摘要、错误恢复和 schema 兼容。
8. 改善 UI: 工作台层级、响应式、可访问性、减少过度嵌套卡片。

硬性约束:
1. 不引入后端、账号系统、云同步或云端 AI API。
2. 不破坏现有 IndexedDB 数据, schema 变更必须有 Dexie version 迁移。
3. 不破坏项目导入导出能力。
4. 盲测模式不得显示文件名、标签、source。
5. 对战快捷键必须保持可用, 撤销必须重新计算排名。
6. 每次阶段完成后运行 npm run build, 并尽可能运行 npm run test 和 npm run lint。
```

### 18.2 新建同类项目提示词

```text
你要开发一个纯前端本地应用, 名为 Pairwise Studio。

它是一个项目制的成对比较排序与分析工具。一个 Project 拥有一个 Dataset, 一个 Project 内可创建多场 Competition。每场 Competition 基于该 Project 的 Dataset 选择参赛 item, 保存自己的赛制、比较记录、排名结果和分析报告。

MVP 支持 image 和 text 两种 item 类型, 只实现 elo_ladder 赛制。用户每次看到两个 item, 选择更好的一个, 也可以选择平局、都不好、跳过。比赛结束后生成报告, 包括最终排名、分数、胜负记录、比较次数、可信度、基础图表和可解释洞察。应用必须支持完整项目导入和导出, 因为所有数据都保存在浏览器本地。

技术栈:
Vite + React + TypeScript + Tailwind CSS + Dexie.js + Zustand + Recharts + JSZip。

请按计划书先完成稳定 MVP, 再做产品成熟化。不要实现后端、账号系统、云同步或云端 AI API。
```
