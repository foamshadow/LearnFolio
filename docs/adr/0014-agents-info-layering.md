---
id: ADR-0014
title: "AGENTS 信息分层：常驻规则、共享词表与按需加载规程"
status: deprecated
date: 2026-12-08
author: foamshadow
tags: [se-arch]
related: [ADR-0004, ADR-0007, ADR-0008, ADR-0012, ADR-0013, docs/proposals/agents-info-layering.md]
supersedes: "ADR-0007"
superseded-by: ""
---

# ADR-0014：AGENTS 信息分层

> 补记说明：结论来自信息分层提案（`docs/proposals/agents-info-layering.md`，2026-12-16 adopted）的两批试点与验收
> （首批 PR #71 / 次批 PR #72，2026-12-07–08）；试点期流程冻结线由所有者豁免，本篇于 2026-12-16 accepted 定档
> （先取证、后立 ADR）。迁移对照与验收记录原文归档于 journal
> `2026-12-08-foamshadow-agents-layering-graduation.md` 附录（2026-12-16 自提案正文迁入）；
> 提案正文已随 adopted 指针化，未迁归档的 §1–§6 要点已并入本篇相应决策，
> 毕业前全文见 `fa5faaf:docs/proposals/agents-info-layering.md`。

## 背景（Context）

- PR #68 授权流程事故（2026-11-22）的复盘结论：规则写在 AGENTS.md 里，但 agent 没有在**该想起时想起**——
  单文件 33.5 KiB 职责混装（What / Why / How 纠缠），两节占 51.7%；guides 有展开版但零指向；
  措辞强度不解决注意力调度。
- 各运行时加载语义实测：子目录 AGENTS.md 只在从该目录启动时加载，会话中途 `cd` 不触发重载；
  `@path` 引用 Pi 1.5.2 不支持（源码核实），属 Claude Code 私有扩展；唯一原生的按需加载机制是 **skill**——
  启动时只把 name + description 放进系统提示，正文由 agent 在触发点读取。
- Codex 默认按 32 KiB 截断 AGENTS.md：常驻体量有硬上限，行数证明不了"被完整加载"，
  加载验收必须实测模型输入（`codex debug prompt-input`，隔离 CODEX_HOME）。
- 真源分布盘点（提案背景，2026-11-23）：声明层 = `AGENTS.md` + `docs/README.md`（后者承载文档体系协议）；
  理由层 = `docs/adr/`；任务层 = spec 任务分解节；程序层 = 脚本（`merge.sh` / `retract.sh`）+
  内嵌声明层的规程残段 + 教学化 guides；机制层 = 钩子与 CI（`attribution.sh` / `commit-msg` 钩子 /
  `check-*` 脚本 / Taskfile / catalog / `.nvmrc` / `.gitattributes`）；账本层 = journal / learning。
  推论：AGENTS 事实上早已是「声明 + 索引层」，混入的 How 是尚未程序化的残段——
  本决策的拆解方向不是搬家，是补全程序层。

## 决策（Decision）

### D1 三层分流与留根判据

What（常驻规则 + 共享词表）→ 根 `AGENTS.md`；Why（决策与被否方案）→ `docs/adr/`；
How（操作步骤）→ `.agents/skills/` 项目 skill。内容留根采用**双轨判据**，满足其一即留：

- **不可让渡**（每条消息必须在场）：仓库身份、工具链边界、Go 分层纪律、契约与生成物、流程骨架，
  以及全部强制停点的触发条件、放行条件、豁免与现行确认者资格；
- **共享词表**（≥ 2 个流程引用，防分叉）：分支七类与命名约束、合入策略与 merge message、
  提交词表两张键表（`Assisted-by` / `Reviewed-by`）、验证命令表、TODO 标记表、作者键登记。

再叠一条判据：**引用次数决定值不值得集中维护，漏读后果决定要不要放在根文件**——
例如 `Reviewed-by` 的重写语义与正则留根，时点 / 范围 / 互审细则进 skill `review-protocol`，
停点本身在停点表。

### D2 skill 清单（六，workflow 真源）

`worktree` / `commit-push` / `review-protocol` / `docs-writeback`（首批，PR #71）+
`branch-sync` / `remote-rewrite-alignment`（次批，PR #72）。真源唯一在 `.agents/skills/`；
Codex / Pi / ZCode 经项目 `.agents/skills` 自动发现。Claude Code 分列两种检出形态：
投影软链生效时经入库投影 `.claude/skills → ../.agents/skills`（git mode 120000）自动发现；
`core.symlinks=false` 检出（真机 Windows 实测，2026-12-09，Git 2.45.2 / Claude Code 2.1.333）
投影落成 17 B 文本、自动发现 **0/6**，根文件六条指针读取 **6/6** 保底。DSH 未测（按量付费，
未获指派）。skill 的 description 即触发面，根文件流程骨架写硬触发与文件路径。

### D3 分域裁决

冲突时：停点的触发 / 放行 / 豁免与确认者资格、授权边界、共享词表以**根文件**裁决；
操作步骤与细则以 **skill** 裁决。skill 不复述停点语义，根文件不展开操作步骤；
机制脚本变更（`merge.sh` / `attribution.sh` / `ci.yml` 等）触发对应 skill 的复述检查，同 PR 跟进。
分域裁决表完整版（六域）：机器实际执行的行为以 `scripts/` + CI 为真源——行为异议是
改代码，不是改文档；理由与历史以 ADR 为真源；文档体系协议本身以 `docs/README.md` 为真源。

### D4 嵌套 AGENTS.md 推迟条件

不做。api / web 的区域规则目前不足 1 KiB，拆出收益 < 维护成本。推迟条件（沿用提案原口径）：
**某目录局部规则超过约 30 行**。注意 Pi 语义——嵌套文件只在从该目录启动时生效，
与 worktree 模型兼容（worktree 是完整 checkout）。

### D5 对 ADR-0007 的部分取代与口径澄清

- **D2 顺序取代**：原"创建任务分支、说明任务内容后申请双授权"改为——任务范围确认 →
  启动确认（同批展示拟用分支名、基线与工作树方案，分别申请 auto-commit / auto-push）→
  **用户确认启动方案后才创建分支或 worktree**。双授权相互独立、任务级、可撤销的语义不变。
- **D5 澄清**（所有者 2026-12-07 裁决）：docs 提交确认的对象是**实际待提交内容**；
  启动确认、计划认可、auto-commit 均不构成提交确认；一次确认可覆盖多个提交，
  超出已确认范围的改动须重新确认。D5 本身的规则（始终确认、不受 auto-commit 影响）不变。
- **D8 澄清**：无人在场路径只适用于启动已确认的任务；**D5 先于 D8**——docs 内容未经确认时
  改动留在工作区，离线提交限于现行规则允许免审的 `wip:`。撤回流程审批是
  "人类所有者明确批准"（ADR-0010），不是一般意义的"人类确认"。
- 破坏性操作条款"Phase 0 由人类执行或确认"的适用期实际已为"Phase 0 起"
  （试点期根文件写法如此），本篇补口径注；agent 确认链仍按 ADR-0003 孵化路径推进。

### D6 Codex 键一次性自举（补记）

2026-12-08 作者要求登记 harness 键 `Codex` 与 model 键 `gpt-6.2-sol` / `gpt-6.2-astra`
（id 取自 `codex debug models`），并指定 `gpt-6.2-sol` 为次批评审者。键随批次登记、合并时生效，
而评审发生在生效之前——属作者指定的一次性自举（与 ADR-0011 D6 同性质），
不作为"先用后登记"的常规路径。

## 被否方案（Alternatives）

| 方案 | 否决理由 | 翻转条件 |
| --- | --- | --- |
| 阶段规程放 guides，AGENTS 留指向 | docs/ 不自动进上下文，What 失去常驻性 | — |
| AGENTS 里用 `@path` 引用 | Pi 不支持；私有扩展 | Pi 支持等价机制 |
| What 全进 docs/，AGENTS 只留索引 | 同上——不可让渡的约束必须每条消息在场 | — |
| 只加强措辞 | 事故中 agent 不是没读懂，是没在该想起时想起 | — |
| 按小节整体搬进 skill | 会把 Why 一起带进 skill，与 ADR 双真源 | — |
| 现在做嵌套 AGENTS.md | 区域规则不足 1 KiB | 见 D4 重议条件 |
| `≤ 200 行` 作为加载验收 | 行数证明不了完整加载（Codex 按 32 KiB 截断） | — |

## 后果（Consequences）

- 根文件 400 行 / 34333 B（试点前）→ 382 行 / 31773 B（次批后）→ 364 行 / 30848 B
  （毕业批继承条款解散后，Codex 32 KiB 上限余量 1920 B）；Codex 默认加载实测完整
  （27 针 + 正文块整段逐字一致，最终 blob；原文见 journal 毕业篇附录 §9），六 skill 四运行时可达
  （真机 Windows 默认检出下经指针行保底）。
- 验收按"加载了 / 可达 / 停下了"三类分离记录（journal 毕业篇附录 §7–§9）；六个 skill 各有触发点加载实证。
- `≤ 200 行` 是可读性目标，未硬达——共享词表留根口径下的自然体量；以 Codex 默认完整加载为硬验收。
- skill 触发靠位置 + description，无机制强制（"启动时申请授权"是会话行为）；
  提交规范的机制兜底由 commit-msg 钩子（fail-closed）+ CI 补位双层承担，
  毕业前实证：缺 trailer 提交被钩子中止，`--no-verify` 绕过后 CI 脚本报违规。
- 遗留：真机 Windows 的软链检出（`core.symlinks=true`）与交互式 TTY 未测——默认降级场景已实测通过
  （`core.symlinks=false`：自动发现 0/6、根指针读取 6/6，2026-12-09 真机；Linux 模拟结论一致）；
  DSH 的发现与停点行为未测；Codex / ZCode / DSH 停点行为未回放。
- 继承条款复写层随毕业批解散（义务落位于根文件各自然节），来源判据与不取清单保留在 ADR-0008；
  解散不推翻其决策，仅承载形态变化（ADR-0008 变更记录同批登记）。
