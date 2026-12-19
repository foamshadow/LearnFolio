---
name: branch-sync
description: 'Use when 切任务分支、把任务分支或本地 dev 同步到最新基线（rebase）、执行合并、打 release tag、处理 dev 的 push CI 红、走 hotfix 与 backport 回流（branching, syncing with dev, merging, tagging, rollback, hotfix and backport operations）。'
---

# branch-sync：分支、同步、合并与打点操作规程

> 停点（rebase 前备份、整理提交历史、PR 合并授权、破坏性操作——含打 tag 与 `git revert -m`）与词表（分支八类、
> 合入策略、merge message、版本号与 tag、三层历史读法）在根 `AGENTS.md`「强制停点表」「分支与版本」「提交词表」；
> 本 skill 只承载操作步骤，冲突时停点与词表以根文件为准。

## 执行合并

- SPEC-0004 生效后，成员 PR 仅凭有效 Agent PASS 按 docs/guides/learn-finalize.md 逐人回收，
  不走合并入口。聚合 PR 先用 `task merge -- <编号> --dry-run` 预检，再按下述授权执行。
  脚本先备份，按实际第一父复验，通过后清理未移动的引用。异常保留远端备份与封批登记，
  用 `task learn:recover -- <编号>` 诊断，实际修复走 PR。详见 `docs/guides/merge.md`。

- 合并执行 `task merge`（即 `scripts/merge.sh`）：前置核验有效 `REVIEW: PASS`（target = 当前 PR head、
  body-sha256 = 当前标题与描述）、写回完成、CI 门禁全绿，并已取得人类明确合并授权（停点「PR 合并授权」；
  `dev → main` 由人类执行或确认）。docs squash 用 PASS 快照生成正文，code `--no-ff`、merge commit 正文为空。
  协议与快照格式见 skill `review-protocol`，操作讲解见 `docs/guides/merge.md`；先 `--dry-run` 可演练。

## feat 同步 dev

- SPEC-0004：改写已公开参考分支或删除未合入的参考分支前，盘点该任务所有未结束批次。
  如有相关批次，取得推送许可后将远端旧 tip 发布到唯一的 `backup/*`，每个登记的
  `reference.previous` 都追加 tip 与引用，从干净克隆 fetch 核实，再按原停点执行操作。
  封批摘要因此变动时更新聚合 PR 并重审。共用备份保留至相关批次全部核验落地或关闭。
  远端备份不替代 rebase 前本地备份，原始 Feat-Base 保持不变。

- feat 同步 dev：仅在冲突或 ci-ok 红疑基线时 `git rebase dev`；同步即作废 approved 需重审；
  分支保护不开 "Require up to date"（与整理门过约束死锁，补偿 = push 触发 CI，见 ADR-0003）

## hotfix 与 backport

- hotfix 合回 main 并 tag 后，经 **backport/ 分支回流 dev（禁 cherry-pick，机理见
  ADR-0003）**：从 dev 切 backport/<短名>，`git merge <hotfix tag>`，PR 回 dev

## dev 的 push CI 红

- dev 的 push CI 红 = 语义冲突落地：开 fix/ 修复，或 `git revert -m 1` 回滚
  （被 revert 的任务重合入不带回内容，须 revert 那个 revert）

## release tag 打点

- **release tag 打在发布内容的代表 commit**（`git fetch origin` 后取 `origin/` 引用，
  不依赖本地新鲜度——本地 dev/main 落后时打本地 ref 会打错 commit 且不报错）：
  **收口 tag 打 merge commit = `origin/main`**（在 main 第一父链上，"main 第一父链 +
  tag = 版本史"读法与 describe 才成立——**仅 main 侧**：收口 merge commit 不在 dev
  祖先，dev 侧 `git describe` 解析不到收口 tag；Phase 1 部署若用 describe 生成镜像
  tag / 版本号，dev 构建会拿到旧 tag 或失败——版本号一律以 main 侧为准或显式注入）；
  **hotfix tag 打 hotfix tip = `origin/main^2`**（merge 第二父：被删分支的改动靠 tag
  留存，且 backport 的 `git merge <tag>` 依赖它指向 hotfix 线本身——指向 merge commit
  会把整条 main 线并进 dev）
来源：AGENTS.md「分支与版本」节的操作条款，2026-12-08 随 docs/proposals/agents-info-layering 次批迁入，原文照搬；
决策出处 ADR-0003、ADR-0005、ADR-0010。
