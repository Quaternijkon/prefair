# Pairwise Studio

一个纯前端、本地优先的成对比较排序与分析工具。支持图片和文本项目。采用 Material Design 3 设计规范。

## 功能

- 创建图片或文本项目
- 导入同类型数据（图片支持拖拽，文本支持批量粘贴）
- 在一个项目内创建多场比赛
- Elo 积分排位赛成对比较
- 实时排名与可信度评估
- 丰富的分析报告（评分分布、胜负统计、可信度分布、雷达图）
- 深度洞察（稳定冠军、争议项目、黑马候选人、淘汰候选、标签分析）
- 完整项目导出/导入（zip 格式）
- 键盘快捷键支持

## 技术栈

Vite + React 19 + TypeScript + Tailwind CSS v4 + Dexie.js + Zustand + Recharts + JSZip

## 开发

```bash
npm install
npm run dev
npm run build
npm run test
```

## 部署 (GitHub Pages)

推送代码后，GitHub Actions 会自动部署到 GitHub Pages。

## 数据存储

所有数据保存在浏览器本地 IndexedDB 中。请定期导出项目备份，避免数据丢失。
