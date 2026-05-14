# Pairwise Studio 二阶段产品路线图与计划书

> 生成日期: 2026-05-15  
> 架构边界: 继续保持离线静态网页架构。应用仍然是 Vite + React + TypeScript + Tailwind + Zustand + Dexie/IndexedDB + Recharts，不引入后端、账号系统、云同步、云端 AI API 或强依赖在线服务。  
> 二阶段主题: 从“成对比较排序工具”升级为“本地优先的个人决策工作台”，围绕解决选择困难症扩宽完整决策链路。

---

## 1. 当前产品基线

Pairwise Studio 当前已经具备以下核心能力:

1. 本地项目制工作流: Project -> Dataset -> Competition -> Result/Report。
2. 图片和文本两类候选项管理。
3. 本地 IndexedDB 存储，完整项目 zip 导入导出。
4. 多种比赛模式入口: 智能快排、锦标赛、瑞士轮、Elo 排位、循环赛。
5. 成对比较、实时排名、可信度估算、胜负统计和可解释报告。
6. 深浅色主题、Google/ChatGPT 风格工作台 UI。

二阶段不应推翻这些能力，而是把它们从“排序流程”扩展为“做出选择并能解释选择”的完整产品体验。

---

## 2. 二阶段产品定位

### 2.1 产品一句话

Pairwise Studio 是一个完全离线、本地优先的决策工作台，帮助用户把混乱的选择题拆成可比较的选项、标准、阶段和证据，最后得到一个能被自己信服的决定。

### 2.2 核心问题

当前产品已经能回答“哪个选项排名更高”，但选择困难症用户通常还需要回答:

1. 我到底在做什么选择？
2. 哪些标准真的重要？
3. 哪些选项不值得继续比较？
4. 这次结果为什么可信？
5. 如果我后悔，应该回看什么证据？
6. 我能不能保存一套常用决策方法，下次少纠结一点？

二阶段围绕这些问题扩宽产品能力。

### 2.3 产品原则

1. 离线优先: 所有数据默认保存在 IndexedDB，本地导入导出是核心安全机制。
2. 静态可部署: 保持 GitHub Pages 可部署，不要求服务器运行时。
3. 低认知负担: 默认推荐路径必须比高级配置更显眼。
4. 决策可解释: 结果页必须给出“为什么是它”“还有哪些不确定”“下一步该做什么”。
5. 支持渐进式深入: 用户可以只用快速模式，也可以展开维度、权重、阶段、复盘。
6. 不伪装成客观真理: 报告表达应强调“基于你的选择记录”，避免过度承诺。

---

## 3. 二阶段目标与非目标

### 3.1 阶段目标

1. 把 Competition 前置为 Decision: 用户先定义决策问题，再收集候选项和选择模式。
2. 引入决策模板: 快速创建“买东西”“选设计稿”“旅行目的地”“职业机会”“餐厅/活动”等常见选择场景。
3. 引入决策标准与权重: 让用户明确哪些因素重要，支持多维度评价和分维度比较。
4. 引入漏斗式决策流程: 支持初筛、短名单、决赛、最终选择和复盘。
5. 引入决策笔记和证据: 在比较时记录原因、疑虑、优点、缺点和来源。
6. 引入决策复盘: 最终选择后保存“为什么选它”，后续可记录满意度和经验。
7. 增强本地数据可信化: 备份中心、导入冲突处理、项目健康检查。
8. 提升可访问性和移动端体验: 让短会话、碎片时间决策更自然。

### 3.2 明确非目标

1. 不做账号系统。
2. 不做云同步。
3. 不做多人实时协作。
4. 不调用云端 AI 帮用户做决定。
5. 不做在线抓取网页内容。URL 类型仅保存链接、用户手写摘要和本地截图/附件。
6. 不在二阶段实现复杂统计论文级模型作为默认体验。可以保留可替换算法边界。

---

## 4. 目标用户和典型场景

### 4.1 个人高频选择

1. 买电子产品、家具、课程、工具软件。
2. 选旅行目的地、酒店、餐厅、活动方案。
3. 在多个工作机会、学习路线、项目方向之间选择。

### 4.2 创作和生产选择

1. 选 Logo、封面、图片、标题、文案、广告素材。
2. 从多份方案或概念稿里筛选最强候选。
3. 为生成式 AI 输出结果做人工偏好排序。

### 4.3 轻量团队异步选择

仍然不做在线协作，但可以通过导出包完成异步流转:

1. 一人创建候选项和模板。
2. 导出给他人本地比较。
3. 再导入比较记录或报告作为参考。

二阶段只规划数据结构和导入导出能力，不做实时多人系统。

---

## 5. 二阶段功能支柱

### 5.1 决策定义: Decision Brief

目的: 在开始比较前，帮助用户把模糊纠结变成明确问题。

功能:

1. 决策标题: “我要选择什么？”
2. 决策背景: “为什么现在要做这个决定？”
3. 决策类型: 购买、创作、出行、职业、学习、生活、通用。
4. 约束条件: 预算、时间、必须满足、不能接受。
5. 结果目标: 选 1 个、选 Top 3、淘汰一批、形成排序。
6. 决策截止时间: 本地字段，仅用于提示和导出，不依赖服务器。
7. 风险等级: 低风险快速选、中风险建议短名单、高风险建议多维度。

验收标准:

1. 用户可以从项目首页创建 Decision Brief。
2. 未填写 Brief 也能继续，但推荐模板会引导填写。
3. Brief 内容进入最终报告。

### 5.2 决策模板: Decision Templates

目的: 让选择困难用户不用每次从空白开始。

内置模板:

1. 购买决策: 价格、质量、长期价值、易用性、风险。
2. 设计稿选择: 视觉吸引力、清晰度、品牌一致性、可落地性。
3. 旅行目的地: 成本、便利性、新鲜感、舒适度、同伴偏好。
4. 职业机会: 成长、收入、团队、稳定性、兴趣匹配。
5. 餐厅/活动: 距离、预算、氛围、口味/体验、适合同行人。
6. 通用 Top K 筛选: 快速初筛、短名单、最终对决。

模板包含:

1. 默认决策类型。
2. 推荐比较模式。
3. 推荐标准和权重。
4. 推荐候选项字段。
5. 推荐报告视角。

验收标准:

1. 用户可以选择模板创建项目或决策。
2. 模板生成后仍可编辑，不锁死流程。
3. 模板全部离线内置，可以导出自定义模板。

### 5.3 候选项收集增强: Option Intake

目的: 降低“整理候选项”成本。

新增能力:

1. 混合候选项草案: 决策阶段允许 text/image/link/local-file-reference 混合录入，进入比赛前提示兼容性。
2. URL 候选项: 保存 URL、标题、用户摘要、价格/备注，不在线抓取。
3. 本地附件引用: 可把 PDF、图片、截图作为 Blob 保存，仍在 IndexedDB 中。
4. 候选项字段模板: 价格、来源、优点、缺点、疑虑、必须条件。
5. 快速初筛状态: inbox、keep、maybe、drop、winner、archived。
6. 候选项去重提示: 基于名称、URL、文件名做本地启发式提示。
7. 候选项质量检查: 缺少名称、缺少关键信息、附件过大、本地备份风险。

验收标准:

1. 用户可以在一个决策中先收集混合候选项，再筛选进入可比较集合。
2. URL 数据不依赖网络可用性。
3. 大附件有本地存储提醒，不静默塞满 IndexedDB。

### 5.4 标准和权重: Criteria Lab

目的: 让用户知道自己到底在按什么选择。

功能:

1. 标准列表: 用户可添加 3-7 个决策标准。
2. 标准权重: 简单滑条或 1-5 级重要性，不做复杂表单默认项。
3. 必须项和否决项: 一票否决条件独立于评分。
4. 标准说明: 每个标准有一句“什么算好”。
5. 分维度比赛: 同一批候选项可按不同标准分别比较。
6. 汇总评分: 总分 = 分维度排名/评分 * 权重，报告展示贡献来源。
7. 冲突提示: 某选项综合第一，但在高权重维度表现弱时提示。

验收标准:

1. 简单用户可以跳过 Criteria Lab。
2. 高风险决策模板默认启用 Criteria Lab。
3. 报告能解释权重如何影响最终推荐。

### 5.5 漏斗式选择: Decision Funnel

目的: 用户不应一次性比较所有东西到筋疲力尽。

阶段:

1. Inbox: 收集候选项。
2. Triage: 快速保留/也许/丢弃。
3. Shortlist: 对保留项做智能快排。
4. Finals: 前 2-5 名做锦标赛或多维复核。
5. Decision: 做出选择，记录理由。
6. Review: 复盘满意度和经验。

功能:

1. 每个阶段有明确目标和建议时长。
2. 自动推荐下一阶段: “已足够形成 Top 3，是否进入决赛？”
3. 可回退: 被淘汰项可以恢复。
4. 阶段报告: 每阶段记录为什么淘汰、为什么晋级。
5. 停止条件更人性化: 不只看 maxComparisons，也看稳定性、疲劳、目标是否达成。

验收标准:

1. 用户能在 10-20 次操作内从大量候选项得到短名单。
2. 不再把“比较更多”作为唯一提升可信度建议。
3. 每个阶段都有清晰的 CTA。

### 5.6 对战体验增强: Comparison Session 2.0

目的: 减少连续比较的疲劳和误判。

功能:

1. Session 目标: “本轮完成 12 次，预计 3 分钟”。
2. 休息点: 到达目标后建议暂停或进入结果。
3. 我不确定: 独立结果类型，区别于 skip。
4. 原因笔记: 快捷记录“为什么左边更好”。
5. 快捷标签: 太贵、太复杂、视觉更强、风险更低等模板化原因。
6. 再看一次队列: 用户可把比较加入 review queue。
7. 判断一致性提示: 如果用户反复给出矛盾判断，报告中解释而非报错。
8. 键盘和移动手势: 保留键盘，移动端支持左右选择、上滑跳过。

验收标准:

1. 连续比较不要求用户每次写理由。
2. 理由记录可以进入报告。
3. 不确定和跳过在统计中分开呈现。

### 5.7 结果解释升级: Decision Report 2.0

目的: 让用户不仅看到排名，还能放心做决定。

报告结构:

1. 最终建议: 推荐选项、备选选项、放弃选项。
2. 决策摘要: 决策目标、关键约束、比较模式、样本量。
3. 为什么推荐: 胜负、标准贡献、关键比较、用户笔记。
4. 不确定性: 哪些候选仍接近、哪些标准冲突、哪些判断不一致。
5. 如果要更稳: 建议追加的最小比较，不再泛泛要求大量比较。
6. 反事实提示: “如果你把价格权重提高，排名会怎样？”
7. 可导出格式: Markdown、CSV、JSON、可打印 HTML。
8. 决策承诺: 用户可写下最终选择和理由。

验收标准:

1. 报告首屏必须能回答“我该选哪个，为什么”。
2. 报告不把低可信作为失败，而是给出下一步最小行动。
3. 导出报告包含完整决策链路。

### 5.8 决策日志和复盘: Decision Journal

目的: 选择困难往往来自缺少复盘。产品应帮助用户积累自己的偏好模式。

功能:

1. 最终决定记录: 选了什么、何时选、为什么选。
2. 决策状态: decided、deferred、abandoned、reopened。
3. 满意度复盘: 1-5 分、实际体验、是否后悔、学到什么。
4. 偏好洞察: 本地统计常见高权重标准、经常否决的因素。
5. 复盘提醒导出: 生成 .ics 日历文件，由用户自行加入本地日历。
6. 决策档案: 按类型、日期、满意度、标签筛选历史决策。

验收标准:

1. 不依赖服务器定时任务。
2. 复盘数据只存在本地和导出包中。
3. 首页能展示“最近决策”和“待复盘”。

### 5.9 本地数据中心: Backup & Health Center

目的: 离线静态应用必须让用户信任本地数据。

功能:

1. 备份中心: 显示项目数量、候选项数量、附件占用、最近导出时间。
2. 一键导出全部: 导出所有项目和模板。
3. 增量导出提示: 哪些项目自上次导出后发生变化。
4. 导入预检: 显示 zip 中包含哪些项目、模板、schema 版本。
5. 冲突处理: 新建副本、覆盖当前、只导入模板、只导入报告。
6. 数据健康检查: 孤立 asset、缺失 item、无效 comparison、过大 blob。
7. PWA 离线安装: 静态缓存 app shell，不缓存用户私密数据到远程。

验收标准:

1. 用户能明确知道数据在哪里、如何备份、最近是否安全。
2. 导入不会静默覆盖现有项目。
3. 健康检查可以修复常见孤立数据。

---

## 6. 信息架构调整

二阶段建议将当前 Project 中心扩展为 Decision 中心，但保留 Project 作为兼容层。

### 6.1 新页面

1. DecisionHomePage: 决策首页，展示最近决策、待复盘、模板入口、备份提醒。
2. DecisionSetupPage: 选择模板、填写 Brief、选择目标。
3. OptionBoardPage: 候选项看板，支持 inbox/keep/maybe/drop。
4. CriteriaLabPage: 标准、权重、否决项配置。
5. DecisionFunnelPage: 展示当前阶段和下一步建议。
6. ComparisonSessionPage: 当前 CompetitionPlayPage 的二阶段升级。
7. DecisionReportPage: 当前 CompetitionReportPage 的二阶段升级。
8. DecisionJournalPage: 决策档案和复盘。
9. TemplateLibraryPage: 内置和自定义模板管理。
10. BackupCenterPage: 备份、导入、健康检查。

### 6.2 保留页面

1. ProjectListPage 可逐步改名或包装为 DecisionHomePage。
2. DatasetPage 保留，但在 UI 中改称“候选项”。
3. CompetitionListPage 保留作为高级视图，普通用户默认看到 Decision Funnel。
4. SettingsPage 增加数据、备份、PWA、隐私说明入口。

---

## 7. 数据模型规划

以下模型建议在 Dexie version 2 中新增。若不想一次迁移，可以先用兼容字段挂在 Project/Competition 上，但最终应拆表。

### 7.1 DecisionBrief

字段:

1. id
2. projectId
3. title
4. decisionType
5. background
6. desiredOutcome: single | top_k | ranked_list | elimination
7. stakes: low | medium | high
8. deadlineAt?
9. constraints: string[]
10. dealbreakers: string[]
11. createdAt
12. updatedAt

### 7.2 DecisionCriterion

字段:

1. id
2. projectId
3. briefId?
4. name
5. description
6. weight: number
7. isDealbreaker: boolean
8. order
9. createdAt
10. updatedAt

### 7.3 DecisionTemplate

字段:

1. id
2. name
3. category
4. description
5. defaultMode
6. defaultOutcome
7. criteria[]
8. itemFieldHints[]
9. reportSections[]
10. builtIn: boolean
11. createdAt
12. updatedAt

### 7.4 OptionReviewState

字段:

1. itemId
2. projectId
3. stage: inbox | keep | maybe | drop | finalist | winner | archived
4. reason?
5. updatedAt

### 7.5 ComparisonNote

字段:

1. id
2. comparisonId
3. projectId
4. competitionId
5. winnerReason?
6. uncertaintyReason?
7. tags[]
8. createdAt

### 7.6 DecisionJournalEntry

字段:

1. id
2. projectId
3. briefId?
4. selectedItemIds[]
5. finalReason
6. status: decided | deferred | abandoned | reopened
7. decidedAt
8. reviewAt?
9. satisfactionScore?
10. reviewNote?

### 7.7 BackupManifest

不一定入库，也可以仅导出时生成。

字段:

1. appVersion
2. schemaVersion
3. exportedAt
4. projectCount
5. itemCount
6. assetCount
7. templateCount
8. checksum?

---

## 8. 二阶段里程碑

### 8.1 P2.1 决策模板和 Brief

目标: 用户可以从常见场景模板开始，不再面对空白项目。

范围:

1. 新增 DecisionTemplate 内置数据。
2. 新增 Decision Brief 表单。
3. 项目创建入口改为“选择模板 -> 创建决策”。
4. 报告中展示 Brief 摘要。

主要文件:

1. src/types/decision.ts
2. src/db/db.ts
3. src/db/repositories/decisionRepository.ts
4. src/logic/templates/defaultDecisionTemplates.ts
5. src/pages/DecisionSetupPage.tsx
6. src/pages/ProjectListPage.tsx 或新增 DecisionHomePage.tsx

验收:

1. 从模板创建决策成功。
2. 旧项目仍能打开。
3. 不填写 Brief 也不阻塞旧流程。
4. 导出包包含 Brief 和 Template 数据。

### 8.2 P2.2 候选项看板和初筛

目标: 用户能先整理和缩小候选项，再进入成对比较。

范围:

1. DatasetPage 升级为 OptionBoardPage。
2. 候选项支持 inbox/keep/maybe/drop 状态。
3. 支持 URL 候选项和自定义字段。
4. 支持批量标签、批量阶段切换。
5. 创建比赛时默认只选择 keep 和 maybe。

主要文件:

1. src/types/item.ts
2. src/types/decision.ts
3. src/db/repositories/itemRepository.ts
4. src/pages/DatasetPage.tsx 或 src/pages/OptionBoardPage.tsx
5. src/logic/export/exportProject.ts
6. src/logic/export/importProject.ts

验收:

1. 20 个候选项可在一分钟内初筛到短名单。
2. 被 drop 的候选项默认不进入比赛。
3. 导入导出后候选项阶段保持一致。

### 8.3 P2.3 标准和权重

目标: 高风险选择可以按多个标准拆解，而不是只问“哪个更好”。

范围:

1. CriteriaLabPage。
2. 模板默认生成标准。
3. 每场 Competition 可绑定 criterionId。
4. 报告汇总多维度结果。
5. 支持权重调整后的即时排名预览。

主要文件:

1. src/types/decision.ts
2. src/logic/criteria/weightedScoring.ts
3. src/logic/criteria/weightedScoring.test.ts
4. src/pages/CriteriaLabPage.tsx
5. src/logic/analytics/reportBuilder.ts
6. src/pages/CompetitionReportPage.tsx

验收:

1. 用户可以创建 3-7 个标准。
2. 权重变化会影响综合排名。
3. 报告能解释每个标准的贡献。
4. 用户可以跳过标准流程使用快速模式。

### 8.4 P2.4 决策漏斗和 Session 2.0

目标: 减少疲劳，让用户自然从大量候选项走到最终选择。

范围:

1. DecisionFunnelPage 展示阶段进度。
2. Comparison Session 增加本轮目标、休息点、我不确定、原因标签。
3. Pairing 逻辑根据阶段推荐下一步。
4. 结果页增加“进入决赛”“追加最小比较”“做出决定”CTA。

主要文件:

1. src/types/decision.ts
2. src/types/comparison.ts
3. src/logic/pairing/smartPairSelector.ts
4. src/logic/decision/nextAction.ts
5. src/pages/CompetitionPlayPage.tsx
6. src/pages/CompetitionResultsPage.tsx

验收:

1. 用户完成一轮 session 后看到明确下一步。
2. “我不确定”不会污染胜负统计。
3. 报告能识别高不确定候选项。
4. 键盘操作仍然高效。

### 8.5 P2.5 Decision Report 2.0 和 Journal

目标: 产品交付的不只是排名，而是一个可回看的决定。

范围:

1. Report 首屏改为最终建议。
2. 报告增加“为什么推荐”“保留疑虑”“最小追加比较”。
3. 用户可以保存最终选择。
4. Journal 展示历史决策和满意度复盘。
5. 支持 Markdown/HTML 导出完整决策报告。

主要文件:

1. src/types/report.ts
2. src/types/decision.ts
3. src/db/repositories/journalRepository.ts
4. src/logic/analytics/decisionRecommendation.ts
5. src/logic/export/exportReportMarkdown.ts
6. src/pages/CompetitionReportPage.tsx
7. src/pages/DecisionJournalPage.tsx

验收:

1. 报告首屏能直接回答“选哪个，为什么”。
2. 用户能保存最终决定和理由。
3. 复盘记录可以导出和导入。
4. 历史决策可按类型、时间、满意度筛选。

### 8.6 P2.6 Backup Center 和 PWA

目标: 让离线静态产品更可信、更像可长期使用的本地工具。

范围:

1. BackupCenterPage。
2. 一键导出全部。
3. 导入预检和冲突处理。
4. 数据健康检查。
5. PWA manifest 和 service worker 缓存 app shell。

主要文件:

1. public/manifest.webmanifest
2. public/icons/*
3. src/logic/backup/backupAll.ts
4. src/logic/backup/inspectImport.ts
5. src/logic/backup/healthCheck.ts
6. src/pages/BackupCenterPage.tsx
7. src/pages/SettingsPage.tsx

验收:

1. 用户能导出全部数据。
2. 导入前能看到将导入什么。
3. 冲突不会静默覆盖。
4. 应用可安装为 PWA，并在离线时打开 app shell。

---

## 9. 推荐执行顺序

二阶段建议按以下顺序推进:

1. P2.1 模板和 Brief: 先解决“从哪里开始”的问题。
2. P2.2 候选项看板: 再解决“选项太多”的问题。
3. P2.4 漏斗和 Session: 接着解决“比较太累”的问题。
4. P2.3 标准和权重: 对高风险决策提供更深能力。
5. P2.5 Report 和 Journal: 把结果沉淀成可复盘资产。
6. P2.6 Backup 和 PWA: 强化长期使用和离线可信。

P2.3 和 P2.4 可根据开发资源对调。如果用户反馈主要是“比较疲劳”，优先 P2.4；如果反馈主要是“结果无法解释”，优先 P2.3。

---

## 10. 成功指标

### 10.1 产品指标

1. 新用户首次创建决策成功率。
2. 从创建决策到进入第一次比较的时间。
3. 大候选集进入短名单的操作次数。
4. 比赛中途放弃率。
5. 用户保存最终决定的比例。
6. 报告导出比例。
7. 项目备份比例。

### 10.2 体验指标

1. 用户是否能在不阅读说明的情况下理解模板、阶段和模式。
2. 报告是否能在首屏解释最终推荐。
3. 用户是否知道哪些不确定性还存在。
4. 用户是否能在移动端完成一轮短 session。

### 10.3 工程指标

1. npm run test 通过。
2. npm run lint 通过。
3. npm run build 通过。
4. 旧项目数据迁移后可打开。
5. 导入导出覆盖新增表。
6. IndexedDB schema 迁移有测试。

---

## 11. 风险和约束

### 11.1 IndexedDB 迁移风险

新增表会引入 Dexie version 升级。必须:

1. 保留旧 schema 数据。
2. 给新增字段设置默认值。
3. 在导入旧 zip 时补齐缺失表。
4. 给迁移写回归测试。

### 11.2 功能膨胀风险

选择困难症产品不能把用户淹没在配置里。必须:

1. 默认走模板和推荐模式。
2. 高级功能折叠。
3. 每页只突出一个下一步动作。
4. 不在首屏展示复杂统计参数。

### 11.3 离线附件容量风险

图片、PDF、截图可能快速撑大 IndexedDB。必须:

1. 显示项目占用估算。
2. 大文件导入前提示。
3. 支持清理孤立附件。
4. 导出时提示 zip 体积。

### 11.4 可信度误解风险

用户可能把 confidence 当成客观真理。必须:

1. 文案明确“基于当前比较记录”。
2. 报告展示样本量和不确定来源。
3. 不把低可信写成失败，而写成最小下一步建议。

---

## 12. 二阶段交付标准

二阶段完成时，产品应满足:

1. 用户可以从模板创建一个决策，而不是从空白项目开始。
2. 用户可以收集大量候选项，并通过初筛进入短名单。
3. 用户可以选择是否按标准和权重做更深入判断。
4. 用户可以通过漏斗流程从候选项走到最终选择。
5. 用户可以看到解释充分的最终报告。
6. 用户可以保存最终决定并在之后复盘。
7. 用户可以导出全部本地数据并安全导入。
8. 应用仍可作为纯静态网页部署到 GitHub Pages。
9. 不需要后端、账号、云同步或在线 AI。

---

## 13. 给后续 Agent 的执行提示词

你正在开发 Pairwise Studio 二阶段。该产品必须保持离线静态网页架构，所有数据保存在 IndexedDB，通过 zip/Markdown/CSV/JSON 导入导出，不引入后端、账号系统、云同步或云端 AI API。

当前一阶段已经具备项目、候选项、比赛、成对比较、排名、可信度、报告、导入导出和多模式选择。二阶段目标是把产品从“排序工具”扩展为“个人决策工作台”，重点围绕选择困难症补齐外围能力: 决策模板、Decision Brief、候选项看板、初筛漏斗、标准权重、比较原因、决策报告、决策日志、复盘和备份中心。

执行时必须:

1. 先阅读 `Pairwise_Studio_Phase_2_Roadmap.md` 和现有 `Pairwise_Studio_Agent_Development_Plan.md`。
2. 每个里程碑独立提交。
3. 涉及 IndexedDB schema 时升级 Dexie version 并写迁移测试。
4. 维持旧项目兼容。
5. 更新导入导出覆盖新增数据。
6. 每个阶段运行 `npm run test`、`npm run lint`、`npm run build`。
7. 页面设计继续遵循当前 Google/ChatGPT 风格的工作台体验。
