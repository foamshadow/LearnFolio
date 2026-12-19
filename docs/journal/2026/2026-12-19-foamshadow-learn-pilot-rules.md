---
title: "学习分支试点规则与启动基线演练"
date: 2026-12-19
author: foamshadow
tags: [se-review, tool-git]
related: [SPEC-0004, SPEC-0001, docs/proposals/learn-branch-workflow.md]
---

# 学习分支试点规则与启动基线演练

## 哪些任务能开批

本次 t3 从 `428614848d363153d1b888a006839c95df688fa2` 切出，使用新工具补录本次已确认的
起点，`task feat:base` 输出一致。合入前在该基线上运行 `task learn:eligible` 因 dev 尚无
规则合并而拒绝，符合预期。规则 PR 自己也不具备开批资格。首次正式演练拟用 SPEC-0002 t1，
须在 t3 合入并通过 dev 检查后才切分支，保留当时的实际 SHA。

启动记录随分支保存在本地 Git 公共目录。换机后仅凭 Git 图无法区分原始开发基线与同步结果，
保留负责人启动记录及 PR 声明仍有必要。封批复核复用成员回收的参考 PR 核对逻辑。参考历史
备份由负责人维护，脚本无法发现从未登记、已被替换的中间版本。

## 隔离验证

- 临时 Git 仓库模拟政策合并。记录起点后推进 dev、备份并 rebase，原值未变。新基线伪作
  Feat-Base 时本机对照失败。缺记录、规则前基线、侧支起点及来源冲突均被拒绝。
- 合成事件调用实际 title、pr-meta、attribution 和 ci-ok 脚本，覆盖普通方向、同仓同批
  draft、转正式、跨任务、跨批次、未登记作者、缺失或错误署名。模拟评论追加 BLOCKED
  或变更已审标题，旧 PASS 无法回收。聚合入口通过模拟 GitHub 请求和临时裸远端演练。
- 未创建真实学习分支、发送测试评论或修改 GitHub 保护。真实 draft PR 的评论与工作流、
  成员删源后的 GitHub 元数据和双批次入库须在 t4 记录，不能用合成事件代替。

## PR #84 写回

`task feat:base -- 84` 核对产品 PR 的声明与本地原始记录一致。本地 `task ci` 通过，
包含 30 项学习分支测试、26 项 Herdr 测试及合并回归。A1 的真实起点与 A2 的真实
成员 draft 检查留到 t4。本 PR 只验证普通 feat 路径，不计作真实学习批次。
