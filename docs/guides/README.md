---
title: "guides 学习路径"
author: foamshadow
date: 2026-12-12
status: draft
tags: [se-arch]
related: []
---

# guides 学习路径

第一次参与本仓库，按下面的顺序读，读完就能上手干活。「什么时候用上」列是每篇在项目开发里的用武之地——前六行连起来大致是一次任务从头到尾的顺序，最后两篇按需读。

## 阅读顺序

| # | 教程 | 讲什么 | 什么时候用上 |
| --- | --- | --- | --- |
| 1 | [onboarding](onboarding.md) | 从 clone 到 `task ci`：装环境、跑服务、装协作工具 | 项目开始前，一次性 |
| 2 | [git-workflow](git-workflow.md) | 分支、提交、开 PR——每天干活用的 Git 流程 | 每个任务开工时 |
| 3 | [agent-collaboration](agent-collaboration.md) | 与 agent 协作的规矩：署名、授权、哪些事要人确认 | 开工申请授权时，以及每次提交时 |
| 4 | [ci-gate](ci-gate.md) | CI 红绿灯怎么读，PR 门禁怎么工作 | PR 开启后，读懂红绿灯 |
| 5 | [review](review.md) | 评审怎么进行：BLOCKED / PASS 与评论模板 | PR 进入评审时 |
| 6 | [merge](merge.md) | 合并怎么执行，落地后出了问题怎么修 | 评审通过、拿到合并授权后执行合并；落地出问题再回来查 |
| 7 | [doc-system](doc-system.md) | docs/ 目录的规矩——六类文档怎么改 | 要写或改任何文档时 |
| 8 | [worktree](worktree.md) | 多个工作树并行推进任务 | 需要同时干多个任务时 |

批次维护者另见 [学习分支逐人回收](learn-finalize.md)和[聚合预检与恢复](merge.md#学习批次聚合预检)（SPEC-0004 t1–t2，当前仅隔离验证）。

## 第一次开 PR 前，最少读这些

onboarding（装好环境）→ git-workflow 第 1–5 步 → agent-collaboration 的署名部分 → review 的三个模板。

## 延伸

- 规则原文：`AGENTS.md`；文档体系与词表：[docs/README.md](../README.md)
- 想知道每条规则当初为什么这么定：多数篇的「为什么这样设计」一节（git-workflow / worktree 两篇暂无此节），原始过程在 `docs/journal/`
