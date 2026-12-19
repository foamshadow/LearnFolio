---
title: "学习批次合并的目标漂移与恢复演练"
date: 2026-12-18
author: foamshadow
tags: [se-review, tool-git]
related: [SPEC-0004, docs/proposals/learn-branch-workflow.md]
---

# 学习批次合并的目标漂移与恢复演练

## 正常合并入口的限制

本次演练随 PR #83 登记。2026-12-18 在 #82 合入 dev（`772559b`）后只读核验 LearnFolio。未创建真实批次，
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

## 2026-12-19 调整验收边界

上一节记录的是首轮实现。平台原子锁定会要求额外的合并入口，也会影响普通 PR。此次决定
不要求全员串行，不额外限制页面操作。SPEC-0004 保留废弃的 A6，A8 改验脚本自己的行为。
t3 前仍关闭真实批次。GitHub 请求适配使用模拟 gh 验证，只向临时裸仓库推送备份和测试结果。

新增演练让另一提交在最终检查后修改产品文件，随后在聚合落地后再推进 dev。脚本能定位
本次 PR 的落地节点，按实际第一父验证并保留并发产品改动。若并发提交已创建同路径笔记，
即使内容一致也无法满足“只新增”，保留备份并停止自动处置。

故障注入让成员代码进入产品树，随后修改笔记和无关文件。以错误落地节点为基线，
把纠正差异三方合到当前 dev，在临时库应用导出的补丁，所得树与候选树一致，后续编辑均保留。
再跑诊断不重复修复。同处冲突或封批证据变化时无补丁。此前独立实验还显示，其他文件依赖
错误内容时可能没有文本冲突，因此修复仍须走正常 PR 和 CI。真实 GitHub 合并与删源待试点验证。
