---
title: "SPEC-0002 t5：零结果时如何保留标签选项"
date: 2026-12-27
author: foamshadow
tags: [lang-vue, se-review]
related: [SPEC-0002, SPEC-0004, docs/proposals/task-lifecycle-gates.md]
---

# 零结果时如何保留标签选项

## 启动记录

Feat-Base: 50873eac3f28da6b4213efdf1ad5c6951303fbe9

从 #88 合入后的 dev 创建 `feat/spec-0002-t5-article-list`。学习起点资格检查通过。
创建 PR #89 后核对起点与原记录一致。

## 标签与结果分别计算

两篇真实文章都包含“工程文档”，分别涉及“验收”和“团队协作”。同时选择后两个标签，
交集为空。如果标签也从筛选结果提取，取消选择的入口就会一起消失。

页面查询全部已发布文章并负责排序。组合式函数从这份完整列表派生可选标签，
再从完整列表和选中标签派生匹配文章。筛选操作只更新选中标签，清空后自然恢复原序。
两项单测随 ci:web 运行，覆盖零结果、切换、重置、数据替换和实例隔离。
预渲染测试另行运行，避免每次 CI 多做两次样例构建。

## PR #89 停点复盘

按 docs/proposals/task-lifecycle-gates.md 第 4 节核对至本次写回。

| 停点 | 执行情况 |
| --- | --- |
| #1 三项配置 | 启动时确认自动提交、自动推送和外部 Agent 评审。开发互审和 PR 评审均用 DSH 经 ZLL 调用 DeepSeek V4.1 Flash 1214。 |
| #2 文档分支提交 | 当前为 feat，跳过 docs 分支专用确认。 |
| #3 整理门 | 成员确认方案后先备份，交互式 rebase 依次保留两条提交，每次 pick 后 break。range-diff 显示两条补丁均未变化。 |
| #4 开发互审 | 初次提交前由 DSH 分别审完整暂存差异。两个 break 处各退回暂存区，核对树号与已审结果一致后重建并保留 Reviewed-by。未在 break 处重复派审相同内容。 |
| #5 逐条提交审批 | auto-commit 免逐条审批，每次提交前告知。 |
| #6 逐次推送许可 | auto-push 免逐次许可，首次推送后报告两条整理后的提交。 |
| #7 创建 PR | 双授权齐全，自动创建 PR #89，核对 Feat-Base。 |
| #8 人工 PR 评审 | 外部 Agent 档跳过人工档，最终推送后由独立会话评审，结论以 PR 评论为准。 |
| #9 合并授权 | 尚未到达。有效 PASS 和 CI 通过后另请人确认。 |
| #10 破坏性操作 | 未触发强推、打标、收口或回滚。 |

## 审查记录

| 轮 | 版本 | 审查者 | 层级 | 结果 |
| --- | --- | --- | --- | --- |
| 1 | db3b9b6 → 29b0dd3 | DSH:deepseek-v4.1-flash-1214 | commit 级 | PASS，筛选与单测，树 116e9af。 |
| 2 | 36cb594 → f6c16b2 | DSH:deepseek-v4.1-flash-1214 | commit 级 | PASS，列表与预渲染测试，树 ecf3fce。 |
