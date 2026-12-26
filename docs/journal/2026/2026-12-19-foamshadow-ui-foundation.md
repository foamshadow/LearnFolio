---
title: "SPEC-0002 t1：默认布局与任务生命周期演练"
date: 2026-12-19
author: foamshadow
tags: [lang-vue, se-review]
related: [SPEC-0002, SPEC-0004, docs/proposals/task-lifecycle-gates.md]
---

# 默认布局与任务生命周期演练

## 启动记录

Feat-Base: f19dec38802d3316356b522085219be448ac6e6c

从已同步的 dev 创建 `feat/spec-0002-t1-ui-foundation` 后执行 `task feat:start`，
用同一起点通过 `task learn:eligible`。本次只开发参考实现，未创建学习批次。

## 布局边界与验证

默认布局持有导航数据，SiteNav 通过 props 接收链接，当前路由决定选中项。
布局只保留一个 main，通过默认插槽接收页面。首页在开发态保留入门指南使用的 API 地址，
生产态隐藏。首页插图的点阵通过 CSS Modules 消费语义边框色，避免在主题变化时单独维护配色。

接入 Nuxt UI 后，pnpm 拦下 vue-demi 的版本切换脚本。包内默认入口已经指向 Vue 3，
在 allowBuilds 中显式禁用该脚本。若升级 Vue 主版本或更换适配包，应重新检查默认入口。
Nuxt Fonts 引入的 devframe 和 ESLint 工具链共用的 @devframes/agentic 版本不匹配，
在原依赖范围内将两者锁定到 1.5.0，pnpm peers check 通过。

在生产构建首页检查 320、375、768、1180 像素宽度。四个入口依次指向
`/`、`/articles`、`/timeline`、`/about`，页脚可见，无水平溢出。
目标页面由 t4、t5 接通，t6 验证全站跳转。

## 控制点记录

- ① 启动确认已触发。每次提交前等待人类确认，获准提交后自动推送并报告。
  启动时选用 Herdr 私有 Claude Code（GLM-5.3-Flash，max）。
  12 月 26 日按作者要求改用 Pi（Rainyun，deepseek-v4.1-flash-1214，max）。
  Herdr 按完整模型键匹配，1017 无法代表 1214。在 AGENTS.md 追加新快照，保留旧键以兼容历史署名。
- ② 开发阶段未做 WIP 提交。依赖接入与布局实现可分开审查。

## PR #85 的停点复盘

以下编号对应任务生命周期提案第 4 节停点表。记录截至写回，最终 PR 评审和合并结果以平台记录为准。

| 停点 | 本次执行 |
| --- | --- |
| #1 三项配置 | 已确认逐次提交、自动推送和外部 Agent 评审。开发互审由 Pi 执行，PR 阶段另指定独立 Codex 会话（GPT-6.3-Astra，medium）。 |
| #2 文档分支提交 | 未触发。本任务为 feat，文档写回另按 #5 确认。 |
| #3 整理门 | 人工确认三个 pick，备份后执行交互式 rebase，顺序与 SHA 均未变化。 |
| #4 开发互审 | 执行差异。已逐条审树后生成提交并推送，整理时没有 break 重建。此前整树审查不替代逐条互审。 |
| #5 逐次提交 | 实现批次和 PR 写回分别取得许可，逐条提交前告知。 |
| #6 逐次推送 | 已授予自动推送，免逐次许可，推后报告。 |
| #7 创建 PR | 未授予自动提交，由人明确要求开 PR。 |
| #8 人工 PR 评审 | 外部 Agent 档，独立会话审查最终快照。 |
| #9 合并授权 | 人工明确授权评审通过后合并，执行前仍须核对 PASS、写回与 CI。 |
| #10 破坏性操作 | 未触发。没有强推、打标、收口或回滚。 |

本次先发布逻辑提交，再进入整理门。若要验证 break 点重建，应在首次公开前完成整理与互审，
避免只为演练重写已发布的参考历史。未覆盖的自动开 PR 和 break 重建仍需后续样本。

## 审查记录

| 轮 | 版本 | 审查者 | 层级 | 结果 |
| --- | --- | --- | --- | --- |
| 1 | 暂存树 296fc9e | Pi:deepseek-v4.1-flash-1214 | 提交前整树 | PASS，发现指南模型清单滞后，拆分时同步 |
| 2 | 5494caf | Pi:deepseek-v4.1-flash-1214 | commit 级 | PASS，模型登记与指南 |
| 3 | d645dfe | Pi:deepseek-v4.1-flash-1214 | commit 级 | PASS，依赖与配置 |
| 4 | 8a490a3 | Pi:deepseek-v4.1-flash-1214 | commit 级 | PASS，布局、首页及演练记录 |
