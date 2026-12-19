---
name: commit-push
description: 'Use when 准备 commit、push 或开 PR（about to commit, push, or open a pull request）：包括任务里的第一次 wip 提交、写提交消息、PR 开启前的 rebase -i 整理、push 前自查，以及 PR 里新增依赖时的许可证声明。'
---

# commit-push：提交、推送与开 PR 的操作规程

> 停点（提交前告知、`docs/*` 提交确认、未获 auto-commit 的逐条审批、未获 auto-push 的逐次许可、rebase 前备份与
> `rebase -i` 整理门）与 trailer 词表在根 `AGENTS.md`「强制停点表」「提交词表」；本 skill 只承载操作步骤，
> 冲突时停点与词表以根文件为准。

## 总纲

- **历史美观总纲**：git 历史美观是首要目标，作用域 = **入账层**（dev/main 第一父链
  + PR 整理后的提交序列）——commit 量精简（整理门 fixup 纯噪音、不攒"补一行"碎片）、
  分支结构明确（三层历史读法、任务恒定 merge 形态）、commit 内容合规完善（单一意图、
  可编译，见提交粒度）、无意义分支及时清理（合并后删本地分支，squash 落地用 `-D`；
  远端由 delete_branch_on_merge 自动删）。feat 内 WIP 过程提交不受此限（草稿文化，
  过程史保留正是 --no-ff 的目的）

## 写提交

- feat 内：WIP 高频提交（`wip:` 前缀，message 可草）；**WIP 不要求可编译**，锚点（一个可验证步骤）
  应编译过 / 测试绿——过程保留是 --no-ff 的目的，WIP 不丢人

- 提交粒度（ADR-0007）：整理后一个提交 = 一个完整逻辑单元——单一意图、纯格式化 / 重命名独立、
  不攒"补一行"碎片；PR 整理后保留的每个提交必须可编译（bisect 可用）；合入必须绿（CI）

- 消息写"做了什么 / 为什么"，不写"修复上次的…"（同源）

conventional commits 的适用面与 scope 白名单见根文件「提交词表」。

## PR 前整理

- PR 开启前：rebase -i 整理为逻辑级提交序列——fixup 掉纯噪音（typo 类），保留逻辑步骤；
  整理不是 squash，禁止把整个任务压成一个提交

- 纯文档 PR 例外：`docs/*` 分支单意图、由 GitHub squash 合入（ADR-0005 / ADR-0010）；
  多提交合法，不必先在本地压成一个提交——"禁止整体 squash"只约束代码任务

- 整理时机只允许 PR 前或评审期间增量；**approved 后不再改写**，要改退回重审
  （settings 开 Dismiss stale pull request approvals：新 push 自动作废 approval——
  纪律机制化；副作用 = 评审期间追加 commit 也作废 approval 需重审，与规则一致）

## 推送与开 PR

- SPEC-0004 试点期间，feat 开 PR 前用 `task feat:base` 取启动行，放在描述末尾的署名块之前。
  开 PR 后及同步后用 `task feat:base -- <PR 号>` 对照本地记录，冲突时停止开批并查明来源。
  改写公开参考分支或删除未合入分支前按 skill `branch-sync` 保全相关批次历史。
- 学习分支先确认全部提交适合公开。成员只提交同批 draft PR，描述写 `Learn-Issue: #<编号>`。
  聚合 PR 封批后附登记摘要与收录清单，见 docs/guides/merge.md。

- push 前自查：diff 完整、无半成品、无调试代码、注释到位（继承 harmony §提交纪律）

- push 下限 = 任务级即推（每任务至少一推，防 agent 长任务丢失现场）

- 新增依赖（Go module 与 npm 包）：PR 描述声明其许可证——MIT/Apache/BSD 可入，
  GPL 系评估传染，无许可证禁入

来源：AGENTS.md「提交纪律」节的操作细则，2026-12-07 随 docs/proposals/agents-info-layering 首批迁入，原文照搬；
决策出处 ADR-0005、ADR-0007、ADR-0010。
