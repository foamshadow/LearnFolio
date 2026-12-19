---
name: worktree
description: 'Use when 准备为任务新建 git worktree、给任务分支设置或纠正 upstream、为长时间运行的会话给工作树上锁、分支合并后清理工作树，或处理并行任务的端口与 .env 隔离（creating / locking / syncing / removing a git worktree）。'
---

# worktree：多工作树操作规程

同一仓库允许多工作树并行（多个 agent / 多任务的物理隔离）。**一条分支只能在一个工作树里 checkout**；
工作树只影响本地检出的分支，不改变远端、PR、CI 与分支保护的任何规则。

> 停点与授权边界在根 `AGENTS.md`「强制停点表」与「流程规程索引 · 多工作树」，本 skill 只承载操作步骤；
> 何时可以建树、授权按工作树各自申请且不跨树继承、不进他人工作树操作，均以根文件为准。

- 位置与命名：任务工作树一律在仓库根的 `.worktrees/<短名段>`（已 gitignore，不入库）；短名冲突时用
  `<前缀>-<短名>`。主工作树**优先**常驻 `dev`（或 `main`）；并行任务必须进工作树，单人串行时可临时在主树
  切分支，但不得与任何工作树占用同一分支

- 创建：`git worktree add --no-track -b <分支> .worktrees/<短名> dev`——**加 `--no-track`**：从
  `origin/dev` 起手（或 `branch.autoSetupMerge=always`）会自动把新分支的 upstream 设成 `origin/dev`，
  导致 `git status` 误报 ahead/behind、`git pull` 把 dev 合进任务分支；`push.default=upstream` 时裸
  `git push` 还会尝试推 dev（默认 `simple` 会因分支名不匹配而拒绝，但不应依赖这层）。漏加则
  `git branch --unset-upstream` 补救

- upstream：任务分支只允许跟踪同名远端分支（首次 `git push -u origin <分支>`）；发现指向 `dev` / `main` 立即改正

- 基线：从最新 `dev` 切；落后时在**该工作树内** `git rebase dev` 后再开 PR（approved 后改写会作废审批，同提交纪律）

- 锁：长时 agent 会话用 `git worktree lock --reason "<harness>/<任务>" .worktrees/<短名>`，结束或合入后
  `unlock`。锁不是互斥锁——只在 `.git/worktrees/<id>/` 写 locked 标记，阻止 `prune` / `remove` / `move`
  动这棵树，不阻止任何进程读写文件或跑 git；并发安全仍靠下面的纪律

- 清理：分支合并并删除后 `git worktree remove .worktrees/<短名>`；**禁止**对他人活跃工作树执行
  `remove --force` / `prune`；`git worktree prune` 只清已删目录的元数据，执行前先 `git worktree list`

- 并发纪律：工作树共享同一个 `.git`（对象库、hooks、仓库 config）——禁止进入他人工作树执行
  commit / rebase / checkout / 删除分支；`git gc --prune=now`、修改 hooks 或仓库级 config 前先确认无其他
  活跃工作树；fetch 与只读命令可并行

- 运行态隔离：不同工作树可同时起 dev server / 数据库，端口与 `.env` 本地错开（`.env` 不入库）；
  共享的只有 git 对象与 hooks（lefthook 已落地：钩子装在共享 `.git/hooks`，job 的 `root:`
  按当前工作树解析；`task setup:hooks` 从任一工作树执行都会更新同一套钩子）

- 授权：auto-commit / auto-push 按工作树各自申请、不跨工作树继承（ADR-0007）；一个工作树的 agent
  不得代另一个提交或推送

- 分支八类见 AGENTS.md。SPEC-0004 生效后，从已 fetch 的 dev 切 feat，立即在新树执行
  `task feat:start`，将输出原样保留在任务启动记录。换树、rebase、重新推送都不更新起点。
  无本地副本时向负责人核对原始记录，不从当前 merge-base 猜测。
- 学习批次核对 `task learn:eligible -- <完整起点>` 后，聚合与各成员都用原始 SHA 作为
  `worktree add --no-track -b` 的起点。不得把新 dev 或参考实现合入学习分支。

来源：AGENTS.md「多工作树（worktree）」节，2026-12-07 随 docs/proposals/agents-info-layering 首批迁入，原文照搬；
决策出处 ADR-0003、ADR-0007。
