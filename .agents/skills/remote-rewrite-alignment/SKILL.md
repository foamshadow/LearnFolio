---
name: remote-rewrite-alignment
description: 'Use when `git pull --ff-only` 失败、`git status` 报 diverged、push 被非 fast-forward 拒绝且已知 dev 被远端重写（撤回 / retract 之后），需要核对 `backup/*` 对齐提示并恢复本地分支（recovering a local clone after a remote rewrite）。'
---

# remote-rewrite-alignment：远端重写后的本地对齐规程

> 人类确认与前置自检是停点（根 `AGENTS.md`「强制停点表 · 远端重写后的本地对齐」）；本 skill 承载完整对齐规程，
> 冲突时停点以根文件为准。

## 对齐规程（ADR-0012）

- **远端重写对齐**（撤回 / retract 之后，ADR-0012）：`git pull --ff-only` 失败、status 报
  diverged、push 被非 fast-forward 拒绝，且已知 dev 被重写时——先查 `backup/*` 的对齐提示，
  经**人类确认**后执行 `git fetch origin && git reset --hard origin/dev`；前置自检：
  `git log origin/dev..HEAD` 为空（无未推提交）且工作树干净；工作树脏时**不得直接
  reset**——未提交改动以 `git stash push -u -m <唯一标签>` 或 `wip:` 提交留存，
  无法留存即中止并提示人类；agent 会话遇此状况主动提示人类并对齐（clone 通知机制的
  agent 侧组件，2026-11-19 演练闭项决策）

来源：AGENTS.md「分支与版本 · 远端重写对齐」条，2026-12-08 随 docs/proposals/agents-info-layering 次批迁入，
原文照搬；决策出处 ADR-0010、ADR-0012。
