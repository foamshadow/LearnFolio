---
title: "创建 Herdr 与 learn 提案修订及毕业协作分支"
date: 2026-12-16
author: foamshadow
tags: [se-review, tool-herdr, tool-git]
related: [docs/proposals/herdr-collaboration.md, docs/proposals/learn-branch-workflow.md, ADR-0004, ADR-0007]
---

# Herdr 与 learn 提案的分支交接

从 `dev` 的 `fa5faaf` 创建并推送了 `docs/proposal-graduation-status`。
仓库成员可在该分支接续修订两篇提案、补充演练证据并推进毕业评审。
开分支时，两篇提案和配套规格都处于 `draft`。

## 接手后核对的内容

| 提案 | 配套规格草案 | 毕业前优先核对 |
| --- | --- | --- |
| [Herdr 多 agent 协作](../../proposals/herdr-collaboration.md) | 《herdr 评审派发工具》 | 核对 commit 与 PR 两条评审路径的往返实证，以及共享和自用席位隔离、并发认领与异常回收、快照漂移等边界。核对演练后的正式规程落位。 |
| [learn 学习分支工作流](../../proposals/learn-branch-workflow.md) | 《学习分支工作流试点》 | 核对试点门禁、成员回收与聚合合并复验，再补齐真实任务的双层 PR 和后续批次演练。核对毕业 ADR 与正式规则的落位。 |

接手时先同步共享分支，核对已有改动，再与其他成员协调各自负责的文档和证据。
修订提案时在「演进记录」注明改动、理由和证据出处，实际参与者用登记作者键署名。
提交按仓库规则记录实际的 `Assisted-by`，提交级互审按适用规则填写 `Reviewed-by`。
所需代码实现和试点按配套规格另走任务分支与评审流程，证据回填到对应提案。

两篇提案各自按「毕业条件」核对证据。作者认为成熟后可推进到 `review` 并征求核心意见。
毕业评审通过后，将结论写入正式文档，再将对应提案转为 `adopted`、填写 `adopted-as`，
并保留演进记录与指向正式文档的指针。待验证的条目如实记录，供下一位接手者继续核对。

文档状态跃迁见 [文档体系](../../README.md#proposals-与毕业制)，
提交、推送与评审的授权见 [仓库规程](../../../AGENTS.md)。

## 2026-12-17 交接更新

codeever 完成[毕业核对](2026-12-16-codeever-proposal-graduation-audit.md)，随后
[批准两份规格](2026-12-17-codeever-spec-ready-approval.md)。PR #78 将 SPEC-0003 和
SPEC-0004 推进到 `ready`，两篇提案均保留 `draft`。

本分支的任务到规格就绪为止。PR #78 合入后，从最新的 `dev` 按各自规格分任务实施，
在任务 PR 中记录验收与演练证据。哪篇提案先满足毕业条件，就从当时的 `dev` 另开
`docs/*` 分支送审并登记毕业，两篇可分别推进。
