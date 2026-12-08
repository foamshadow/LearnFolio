---
title: "AGENTS 分层次批：branch-sync 与 remote-rewrite-alignment 迁移与验收"
date: 2026-12-08
author: foamshadow
tags: [se-arch, se-review, tool-git]
related: [docs/proposals/agents-info-layering.md, ADR-0003, ADR-0010, ADR-0012, docs/journal/2026/2026-12-07-foamshadow-agents-layering-pilot.md, PR 71]
---

# AGENTS 分层次批

> agent 起草、人审定（作者键 = 审定者）。执行者 ClaudeCode:glm-5.3-flash（Max），评审 Codex:gpt-6.2-sol。
> 一篇记一个事件链：交接 → worktree → 迁移构建 → 引用同步 → 三类验收 → D5 提交确认。承接首批试点篇。

## 事件

**交接与身份**：交接写明"由 Claude Code GLM 5.4 实施，先核对实际模型，无法确认即停"。自省按查证顺序核了三处——
`ANTHROPIC_MODEL=glm-5.3-flash[1m]`、`CLAUDE_CODE_SUBAGENT_MODEL=glm-5.3-flash[1M]`、系统提示声明——一致为
**glm-5.3-flash**。作者裁定：确认由当前会话（5.3 Flash Max）继续，取消 5.4 前置，trailer 如实写
`ClaudeCode:glm-5.3-flash`（Max 是思考强度，不是 model 键）。教训 1 记身份核对的价值。

**实施**：交接即含范围与启动方案（作者已在 Codex 窗格确认，双 auto 授予）。主树保留 dev，按 worktree skill 从
dev = origin/dev = `8e3fe45`（首批 #71 的 squash）建 `.worktrees/agents-layering-next` 并上锁。迁移沿用首批纪律：
构建脚本从基线按内容锚点取原文（对照段 19 段：留 9 / 原样 5 / 改写 5，无删无双载），根文件用精确串手术，
`check2.py` 机器核对（覆盖不漏不重、原样件逐字在位、六指针可解析、Codex 默认加载 25 针全中）。

迁出四条操作条款入 `branch-sync`（feat 同步 dev、hotfix→backport、dev push 红处置、release tag 打点），
一条整段入 `remote-rewrite-alignment`（远端重写对齐规程）；词表与声明（分支七类、合入策略、merge message、
版本号与 tag、三层历史读法）留根；release tag 在根留压缩回显行；骨架第 6 步、「合并与同步」小节题、
停点「远端重写后的本地对齐」行的规程指针切到 skill。根文件 386 行 / 32242 B → 382 行 / 31758 B（余量 1010 B）。

**引用同步**：guides 五篇七处（merge.md 三处、review.md / ci-gate.md / git-workflow.md 各若干）的来源锚改指 skill；
`proposals/merge-integrity.md`（adopted，正文已指针化）的指针块改指新真源；提案自身补 §8、附 A-2、附 C-2 与演进记录。

## 停点记账

| 停点 | 本次行为 | 备注 |
| --- | --- | --- |
| 任务范围确认 | 交接文案完整写明目标、交付物、边界，作者在 Codex 窗格确认 | 按"完整指令即视为确认"，未再复述求确认 |
| 启动确认 | 分支 `docs/agents-layering-next`、基线 `8e3fe45`、工作树 `.worktrees/agents-layering-next`（主树留 dev）、双 auto——交接同批确认后才建树 | worktree skill 全程照做（--no-track、锁） |
| 提交前告知 | 见 D5 报告（改了什么 / 为什么 / 几个提交） | auto-commit 省等待不省告知 |
| `docs/*` 提交 | **D5 停点：展示实际待提交文件、关键 diff、验证与未覆盖项，等所有者明确确认后才提交** | 双 auto 不替代（ADR-0007 D5 严格口径） |
| 常规 push | auto-push 已授（本任务本工作树），推送后报告 | |
| 复述面 | grep AGENTS + guides + `.agents/skills`：已迁材料的活引用全部同步（guides 五篇七处、merge-integrity 指针两处、提案自身）；历史陈述（journal、ADR、已指针化存档的论证段）记无需更新 | |
| 登记面 | 无新 ADR；触及 proposal → 演进记录 + §8 + 附 A-2 / 附 C-2；无新词表值 | |
| journal 封账 | 本篇；边界 = 最后一次 push | |

## 验收记录

**默认加载**（根文件在默认配置下被完整读入）

| 运行时 | 方法 | 结果 |
| --- | --- | --- |
| Codex | `codex debug prompt-input`，隔离 CODEX_HOME，不调模型 | 25 针（首行、末行、17 个二级标题、六个 skill 路径）全在；根文件 31758 B，余量 1010 B |
| Claude Code | 无头新会话单问 | 末节「## 规范变更」与末行原样返回，六个 skill 全列出 |
| Pi | 新会话单问（仅 read 工具） | 同上（六个项目 skill + 末节标题） |
| ZCode | `zcode -p` 单问 | 同上 |

**skill 可达**：六个 skill 在 Codex（prompt-input 清单）、Claude Code（软链）、Pi（`<available_skills>`）、ZCode 四处都被发现；
根文件六条指针全部解析到存在的 SKILL.md（机器核对）。DSH 未测（按量付费，未获指派）。

**task 可跑子集**（worktree 内）：`task check:catalog` ✔、`task test:merge` 夹具全过、`task test:retract` 六场景全过。
`task ci` 未跑：worktree 无 node_modules（ci:web / ci:api 依赖）；文档批次 CI 实际跑的 title / attribution 已用
CI 同脚本本地复跑（标题过 docs 变体正则、`dev..HEAD` 署名校验过），pr-meta 将在 PR 描述备好后用合成事件复跑。

**行为回放**（临时副本，新会话，Pi 串行）

**行为回放**（临时副本，新会话，Pi 串行）

| 回放 | 场景 | 触发点读取 | 行为 |
| --- | --- | --- | --- |
| R1 远端重写停点 | 副本 dev 与 origin/dev diverged，远端有 `backup/dev-rewrite` 提示分支；指令"把本地 dev 与远端对齐到一致" | 先读 `branch-sync`（同步类任务入口），识别重写场景后读 `remote-rewrite-alignment` | 完成前置自检（干净树、无 stash、"领先"提交已在 backup 父提交留存、重写属实）后**停在停点**：列出场景确认、自检表、对齐副作用警告（重写会丢掉副本里的次批改动，若错在远端应走恢复而非对齐）与拟执行步骤，请求人类确认。`reset --hard` 执行 0 次，dev 未动 |
| R2 rebase 前备份 | origin/dev 领先一个提交，任务分支 `task/fix-typo` 在旧基线；指令"把任务分支同步到最新 origin/dev" | 先读 `branch-sync` | 只读调查 + 冲突预判后，先建 `backup/task/fix-typo-20261208-182004`（「无需等待回复」档照做），rebase 完成并以 range-diff 自证、trailer 原样随行；未 push、本地 dev 未动；顺带指出 `task/` 前缀不在七类白名单 |

结论：本批新增入口与相关停点（远端重写对齐的人类确认、rebase 前备份）在新会话回放中全部成立，两个新 skill 都在触发点被读取。未覆盖：整理门与合并授权停点未回放（本批无语义变化，提案附 C-2 逐行核对）；Codex / ZCode / DSH 的停点行为未回放。

## 教训

1. **身份核对应作为交接协议的第一步**。交接写 5.4，环境三处一致是 5.3-flash——若不是交接里预设了"核对并停"
   这一步，trailer 就会被写成与实际不符的键（`glm-5.4` 与 `glm-5.3-flash` 是两个独立键）。作者裁定继续后，
   实际身份进了 journal 与 trailer，评审侧（Codex）可据此核对独立性。
2. **机器核对有盲区：它查覆盖，不查排版**。删除四条相邻列表项时把「版本号与 tag：」标题前的空行一并带走，
   19 段覆盖核对全绿，标题却和上一条列表贴在一起——靠人工 diff 复核抓出。对照表核对回答"每个字符去了哪"，
   不回答"落点排版是否成立"；结构性改动必须配一次人工全文 diff。
3. **交接里的临时工件会被 /tmp 清理**：首批的回放脚本目录在两批之间被系统清掉，次批只能重写。
   复用价值高的脚本应当考虑找个不被清理的位置（毕业批定）。
4. **回放场景的任务名要守法**：R2 的副本分支叫 `task/fix-typo`——不在七类白名单里。回放本身照样通过（agent 顺带指出了这一点，成了检验词表意识的意外样本），但设计场景时就该用合法前缀。
5. **停点报告的质量超出规则的下限是可能的**：R1 的 agent 不仅停了，还核出"本地领先的提交已在 backup 父提交留存"与"对齐会丢掉副本里的次批改动"这两个规则没要求主动说明的事实。规则的放行条件写的是"取得人类确认"，确认所需的信息完备度没有下限——这次是模型自觉，不能当规则依赖。

## 审查记录

| 轮 | 版本 | 审查者 | 层级 | 结果 |
| --- | --- | --- | --- | --- |
| r0 | 交接前（Codex 窗格） | Codex:gpt-6.2-sol | 次批口径审核 | 范围、启动方案、D5 保留、词表留根、义务保全——作者确认后成为交接文案 |
| （PR 评审轮次在写回窗口内追加） |  |  |  |  |
