---
title: "学习批次合并的目标漂移与恢复演练"
date: 2026-12-18
author: foamshadow
tags: [se-review, tool-git]
related: [SPEC-0004, docs/proposals/learn-branch-workflow.md]
---

# 学习批次合并的目标漂移与恢复演练

## 正常合并入口的限制

2026-12-18 在 #82 合入 dev（`772559b`）后只读核验 LearnFolio。未创建真实批次，
未更改分支保护或仓库设置。

- `gh api repos/foamshadow/LearnFolio` 显示允许 merge、squash，禁用 rebase，合并后自动删分支。
- `gh api repos/foamshadow/LearnFolio/rules/branches/dev` 显示允许 merge 与 squash，
  要求 ci-ok，`strict_required_status_checks_policy=false`。普通文档 PR 仍需要 squash。
- `gh pr merge --help` 提供 `--match-head-commit`。用 `gh api graphql` 自省
  `MergePullRequestInput`，有 `expectedHeadOid` 和 `mergeMethod`，没有预期 base SHA 字段。

设预检通过时 dev 为 D，提交请求前另一条 PR 把 dev 推进到 D′。即使来源 H 仍匹配，
请求也可能在 D′ 上合入。多读一次 dev 只能缩短窗口。页面误选 squash 还会使成员历史丢失，
即使文件树完全一致。现有入口未满足 A6，真实试点保持关闭。下一步需验证能在落地时
同时约束目标、来源和双亲合并方式的服务端入口，并覆盖其他可绕过的合并路径。

## 隔离验证的边界

`task test:learn` 使用临时裸仓库和模拟 GitHub 数据。A5 预检逐个比对登记、PASS、回收
提交与笔记 blob。撤回学习起点、同路径笔记已存在或封批快照变动都会中止。
备份后再次预检若发现 dev 前进，则重算拟合并树。测试端用 `git update-ref --stdin`
事务同时核对两端，模拟最后一次核验后任一端移动时拒绝落地。生产入口没有接入该执行器。

双成员成功路径复核两位成员均可达。模拟自动删源后树异常或误用 squash 时，保留远端
`backup/learn-*` 和预期与实际 SHA、双亲、树及差异。仅克隆 dev 验证 squash 后缺少
聚合对象，再从备份取回聚合 head 和成员历史。恢复前保留证据，禁止自动回滚或清理。
以上演练证明工具可检测并保留恢复依据，GitHub 的实际落地保证仍待验证。
