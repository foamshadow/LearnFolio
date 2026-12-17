---
title: "herdr 与 learn 提案毕业核对：缺口在案，不满足毕业条件"
date: 2026-12-16
author: codeever
tags: [se-review, tool-herdr, tool-git]
related: [docs/proposals/herdr-collaboration.md, docs/proposals/learn-branch-workflow.md, docs/journal/2026/2026-12-16-foamshadow-proposal-graduation-branch.md]
---

# herdr 与 learn 提案毕业核对：缺口在案，不满足毕业条件

## 事件

接手 `docs/proposal-graduation-status` 协作分支（foamshadow 交接篇为上一事件）。指令条件：
看完 proposal 和 spec，没有问题就毕业。核对方式为只读审计：两篇提案的毕业条件逐条对照
journal、PR 记录、`scripts/` 与 CI 现状，并通读两份配套规格草案《herdr 评审派发工具》
《学习分支工作流试点》（均 draft）与 dev 上 #75–#77 的变更。

## 核对结论

**两篇提案均不满足各自毕业条件，依指令的条件分支不毕业，维持 draft。**缺口按交接意图
如实记录（两篇提案「演进记录」各补一条 + 本篇），供后续批次补证。

| 提案 | 已有证据 | 关键缺口 |
| --- | --- | --- |
| herdr-collaboration | commit 级直达评审 ×1（吸收 5064641 评审发现）；PR 级往返 ×2（#65 经编排首演、#66 快照顶格）；旧席位 `rv`/`rv2` 实践 | 2026-12-14 修订的固定席位 + 原子认领体系零演练：席位创建、第 5 pane 分流、三席位隔离、并发认领、异常回收矩阵、快照漂移、钩子改树、回执先于会话；派发工具未实现，现行派发仍只走旧席位 |
| learn-branch-workflow | 无 | 试点前置规则 PR 未落地（AGENTS 分支词表仍七类、`check-title.sh` 方向矩阵无 learn 方向、SPEC-0001-A5 无变更记录）；`scripts/learn-finalize.sh` 与 merge.sh 的 learn 核验不存在；真实批次演练矩阵（双层 PR、回收正反路径、重建恢复、撤回拒绝、自动删分支恢复）未发生 |

## 结构性观察

- herdr：毕业条件要求的边界演练以派发工具为执行载体（规格草案 t1），工具未实现前演练
  没有执行面；review-protocol skill（#77 版）已明确现行派发只走旧席位、新版席位仅演练
  通道——新体系尚未取得"现行规则"地位，先于工具实现毕业会把演练版规则误升为现行。
- learn：距毕业最远——毕业条件以试点规则落地为前置，而规则 PR、两个脚本、真实批次
  全部未开工（试点规格 t1–t4 未启动、验收 A1–A7 全未勾选，如实记账）。

## 后续路径（按交接篇与两份规格草案的任务序）

1. herdr：先实现《herdr 评审派发工具》t1 派发工具（另走任务分支），再按其验收 A1–A7
   补边界演练，证据回填提案「演进记录」。
2. learn（2026-12-17 更正）：原记录误将 t3 排在 t1、t2 之前。按
   [SPEC-0004 的任务分解](../../specs/0004-learn-branch-pilot.md#任务分解)逐项提交独立 PR。
   先用隔离 fixture 验证 t1 逐人回收脚本和 t2 聚合合并核验，再由 t3 启用试点规则。
   t4 选用规则生效后启动且已合入的真实 `feat` 开批演练。
3. 两篇成熟后由作者推进 draft → review 征求核心意见；毕业评审通过后写正式文档结论，
   再转 adopted 并填 `adopted-as`。

## 经验

- 条件式毕业指令的核对必须以**可查证据**（journal / PR / 脚本现状）为准，不以提案的
  自我陈述为准；不满足即停并如实记账，与验收协议同一口径。
- 共享毕业分支的协作读法：核对结果落「分支 journal + 提案演进记录」双层，接手者按
  演进记录增量续核，不重读全文。
