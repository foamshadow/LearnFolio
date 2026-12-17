---
id: SPEC-0003
title: "herdr 评审派发工具"
status: done
author: foamshadow
date: 2026-12-17
tags: [se-arch, tool-herdr]
source: "docs/proposals/herdr-collaboration.md"
related: [ADR-0011, ADR-0013, docs/proposals/herdr-collaboration.md]
supersedes: ""
superseded-by: ""
---

# SPEC-0003：herdr 评审派发工具

## 背景与目标

为 LearnFolio 提供仓库内可调用的 herdr 评审派发命令，支持同机、同一 Herdr 会话内的 commit
级和 PR 级评审。作者选择可用席位，工具负责认领、绑定快照、投递请求和核对回执。Reviewer
按现行评审协议审查并记录结论。

## 设计考量

- **数据流**：作者提供待审对象、目标席位和回传地址。工具生成请求 ID，捕获 Git 或 PR 快照，
  认领席位后发送请求。Reviewer 同一轮回 ACK 并继续审查，完成后回请求 ID、实际快照、署名键和结论。
- **模块边界**：派发工具管理本机认领和请求状态。Reviewer 按评审协议发布结果，作者核对实际
  commit。席位选择由作者结合可用性、评审能力、异源偏好和成本决定。
- **依赖方向**：派发工具调用现有 Git、herdr 和 GitHub CLI。项目规程说明如何运行工具，
  仓库的 PR 评审与合并门禁沿用既有协议。

## 任务分解

| 任务 | 内容 | 验收 | 随带交付 |
| --- | --- | --- | --- |
| t1 | 实现同机评审派发、原子认领、请求与快照核验，覆盖 commit 及 PR 两条路径 | A1–A7 | 更新 `review-protocol` 的操作入口，journal 记录演练结果 |

## 验收标准

- [x] A1 文档说明共享评审席位放入独立评审 tab，自用席位放入作者 tab。共享席位能
  通过固定 agent 名解析到 pane，并核对项目 workspace 和 `review-pool-*` tab。旧席位、
  共享席位及自用席位的派发入口互相排除。单个共享 tab 默认
  最多 4 个 pane，第 5 个建在下一编号 tab，原有席位留在原 pane。
- [x] A2 同一 Herdr server 实例的 worktree 共用一项认领根目录配置。两个派发者同时认领
  同一 pane 时只有一方可以投递。发前失败可释放。回收核对请求和目标身份，旧请求不会
  释放新认领。
- [x] A3 请求附作者回传地址、请求 ID 和快照。正常路径仅派发、同轮 ACK、完成回执。
  完成回执含实际快照、已登记的 reviewer 键和结论。
- [x] A4 commit 级比较固定父提交与暂存树。作者核对生成的实际 commit。暂存树、父提交
  或钩子产物变化时，旧结论失效，纠正错误署名后再推送。
- [x] A5 PR 级核对 head 和 `sha256(title + "\n" + body)`，正式评论沿用现行格式，
  完成回执带链接。快照漂移时旧请求终止并回报，重新派发后才接受新快照的结论。
- [x] A6 投递不明或作者退出时可核查认领。确认原请求终止且席位可接单，或原 pane
  退出且旧请求无法继续执行后才回收。已认领 pane 跨 workspace 移动时，新 pane ID
  不得绕过认领。重派用新请求 ID，迟到回执不会完成新请求。
- [x] A7 journal 各记录一次 commit 级和 PR 级往返，以及共享和自用创建、并发认领、
  发前失败、快照漂移和迟到回执的验证结果。

## 变更记录

- 2026-12-14 起草。将 Herdr 评审派发约定转为可执行工具的交付与验收条件。
- 2026-12-14 补充席位布局、认领回收和快照异常验收。
- 2026-12-14 补充共享评审 tab 容量与分流验收。
- 2026-12-14 增加席位发现隔离、认领配置和跨 workspace 移动验收。
- 2026-12-17 `draft → ready`。codeever（核心成员，非登记作者）批准就绪；实现与演练缺口
  属提案毕业层（2026-12-16 毕业核对在案），由任务分解 t1 交付与验收。
- 2026-12-17 PR #80 完成 t1，A1–A7 验收后转为 `done`。实测与隔离测试的范围见
  [派发演练记录](../journal/2026/2026-12-17-foamshadow-herdr-review-dispatch.md)。
  新入口保留为显式演练，提案毕业与现行入口切换另行评审。
