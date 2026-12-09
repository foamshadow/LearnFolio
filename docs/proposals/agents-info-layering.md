---
title: "AGENTS.md 信息分层：What/Why/How 分流与加载机制"
author: foamshadow
date: 2026-11-22
status: draft
tags: [se-arch]
related: [ADR-0003, ADR-0005, ADR-0007, ADR-0008, ADR-0011, ADR-0013, docs/proposals/task-lifecycle-gates.md, docs/proposals/agent-confirmation-chain.md, docs/proposals/herdr-collaboration.md]
adopted-as: ""
---

# AGENTS.md 信息分层：What/Why/How 分流与加载机制（proposal）

> **存档效力声明**（2026-12-08，2026-12-09 r1 订正）：本文状态 draft，毕业待核心成员确认与所有者转正裁决
> （Windows 真机已测，默认降级验收通过，见 §9）。设计决策已拟由《AGENTS 信息分层：常驻规则、共享词表与
> 按需加载规程》（现为 proposed 编号文档，按规则以标题提及、不进引用链）承载，其 accepted 后即成决策真源，
> 本文 §1–§6 折叠为指针（merge-integrity 先例）；折叠前本文 §1–§6 为设计论证的唯一完整叙述，
> §7–§9 与附 A–C 为验收与迁移对照的历史证据区。

## 背景

### 实证：规则在上下文里，但没有被触发

2026-11-22，Pi（glm-5.4）在 LearnFolio 执行「登记 model 键 glm-5.4」任务（PR #68）。AGENTS.md 第 152 行写着：

> 任务启动时一次性申请 auto-commit / auto-push 两项独立授权（任务级生效、可随时撤销）

agent 读到了、也理解了这条规则，实际行为却是：一路推进到"要提交了"才回头申请授权。结果等价，流程违规——规则要求**先授权再动手**，实际做成了**动手到门口再要票**。

复盘出三层原因，由浅入深：

1. **归类错误**：该行位于「破坏性操作」小节，夹在两条"commit 须告知 / push 须许可"**约束**之间。agent 按小节主题归类——"破坏性操作"→"临动手才查"。但它的语义是**流程起点**。位置与语义错配。
2. **长会话衰减**：该会话前半段全是与仓库无关的工作（配置 pi 扩展、herdr 集成）。仓库任务从中段开始时，agent 的注意力焦点在"技术细节对不对"（正则、分支名、trailer 格式），启动前置项被挤出工作焦点。
3. **结构性诱因**：AGENTS.md 已达 399 行 / 33.5 KiB（`wc -l` / `wc -c`），两种职责混装——既是规范真源，又是机理教学。规则被埋在教学里。

### 量化：两种职责混装

字节口径（`LC_ALL=C awk`，节不含标题行；初版误用 UTF-8 locale 下的 `length()`，实为字符数却标作 KB，经评审指正后重测）：

| 节 | 行 / KiB | 实际触发时机 |
| --- | --- | --- |
| 提交纪律 | 100 / 9.9 | 仅 commit / push / PR 时 |
| 分支与版本 | 84 / 7.4 | 仅建分支 / 合并 / 打 tag 时 |
| 多工作树 | 29 / 2.8 | 仅开新 worktree 时 |
| 文档体系 | 25 / 2.6 | 仅动 docs/ 时 |
| 验证命令 | 20 / 1.8 | 仅自证完成时 |
| 写回清单 | 21 / 1.7 | 仅 PR 窗口 |
| 其余九节（节体） | 97 / 6.4 | 混合 |
| 节标题行 ×15 | 15 / 0.5 | — |
| 文件头（首个 `## ` 之前） | 8 / 0.4 | — |

口径：每行为 UTF-8 字节数 + 1（换行）；四部分之和 = 399 行 / 34276 B（`wc -l` / `wc -c`），逐字节守恒（2026-11-22 快照；11-23 复测 400 行 / 34333 B，差值 = glm-5.4 键表登记 #68）。「其余九节」为节体净量，不含节标题与文件头（初版该行写 120 / 7.3，实为「总数 − 六节」的余量，行名与口径不符，评审 N2 指正）。

上六节合计 26.2 KiB，占总量的 **78%**（按行 70%）；其中「提交纪律」+「分支与版本」两节占 **51.7%**（按行 46.1%）。真正"每条消息都要"的内容（仓库身份、工具链边界、Go 分层、契约）只有 2.3 KiB。

更关键的事实：`docs/guides/` 里**已有** `git-workflow.md`（306 行）、`review.md`（194 行）、`worktree.md`（140 行）、`merge.md`（223 行）等展开版，而 AGENTS.md 里除文档体系节对 `guides/` **目录**的一句定义外，**没有任何一行指向具体 guide**。两层各写各的。

### 真源分布盘点（2026-11-23 补）

「AGENTS 是规则真源」只对声明层成立。逐层核对：

| 层 | 真源位置 | 承载内容 |
| --- | --- | --- |
| 声明（规则说什么） | `AGENTS.md` + `docs/README.md` | 后者承载文档体系协议（编号 / 取代链 / 词表 / 毕业制 / 真源层级 / 决策线），AGENTS 文档体系节只是它的摘要 |
| 理由（为什么） | `docs/adr/` | 含被否方案；README 决策线表 = topic 级 WHY 索引 |
| 任务（做什么活） | `docs/specs/` 任务分解节 | 已有 declare |
| 程序（怎么执行） | 三形态并存 | ① 脚本化：`scripts/merge.sh`、`scripts/retract.sh`；② 内嵌声明层：写回清单 1/2、worktree 节、远端重写对齐——上表 78% 死重的主体；③ 教学化：guides（本提案已定位：不作 agent 载体） |
| 机制（规则被什么物理执行） | `scripts/lib/attribution.sh`（trailer 正则）、`ci.yml` + `.github/scripts/*`、`lefthook.yml` + `scripts/hooks/`、`.gitmessage`、`Taskfile.yml`、`pnpm-workspace.yaml` catalog、`.nvmrc`、`.gitattributes`、`scripts/rulesets.expected.json` | AGENTS 多处已自注「同脚本、同正则源」——机制真源从来不在 AGENTS |
| 账本（非真源） | `docs/journal/`、`docs/learning/` | 过程记录 |

推论：AGENTS.md 事实上早已是「声明 + 索引层」，混入的 How 是尚未程序化的残段。本提案的拆解方向不是「搬家」，是**补全程序层**——让 AGENTS 回归它已经事实上扮演的角色。

### 约束：加载机制决定分层上限

对 Pi 1.5.2 源码（`core/resource-loader.js`）核实：

- 上下文文件加载链 = agent 目录 → cwd → **逐级父目录**（`currentDir = dirname(currentDir)`，只向上）
- **不存在** `@file` 引用机制（Claude Code 的私有扩展，Pi 无等价物）
- 子目录 `AGENTS.md` 只在从该目录启动时加载；会话中途 `cd` 不触发重载
- 唯一原生的按需加载机制是 **skill**：启动时只把 name + description 放进系统提示，正文由 agent 在触发点 `read`

推论：**放进 `docs/` 的任何内容都不会自动进上下文**。What 类规则若落 docs/，等于变成"靠 agent 想起来"——正是本次事故的模式。

2026-12-07 审核补两条硬约束（实测方法见 §7）：

- **Codex 有默认上限**：`project_doc_max_bytes` 默认 32 KiB，超出即截断。现行 AGENTS.md 34333 B——隔离 CODEX_HOME 跑 `codex debug prompt-input`，默认配置下模型看不到末尾「规范变更」节（含流程冻结线），上限调到 64 KiB 才出现。缩短根文件因此有直接收益。
- **skill 可达以"被发现"为前提，各运行时门槛不同**：Codex 与 ZCode 扫描项目 `.agents/skills`；Claude Code 只扫 `.claude/skills`，靠投影软链；Pi 扫描 cwd 及祖先（到 git 根）的 `.agents/skills`，但以**项目信任**为前提——Pi 默认首次进入项目时询问，无 UI 的 print 模式默认不信任（须 `--approve`）。

## 提议

### 1. 判据：按内容性质分流，而非按小节搬家

AGENTS.md 里混装了三种性质的内容，对应三种问题：

| 性质 | 回答的问题 | 例（取自「提交纪律」） | 载体 |
| --- | --- | --- | --- |
| **What** | 现行规则是什么 | 「一个提交 = 一个完整逻辑单元」 | 见 §2 分流 |
| **Why** | 为什么；被否的方案 | 「整理不是 squash，禁止整体压成一个提交」（ADR-0007） | `docs/adr/` |
| **How** | 机理与操作步骤 | 「rebase 前先 `git branch backup/<branch>-<时间戳>`」 | skill（与 What 同住） |

「提交纪律」101 行是三者的纠缠体——这才是"读起来信息太多"的根因，不只是体积。

### 2. What 的分流判据：这条规则在什么时候必须在场

| What 的类型 | 在场要求 | 违反的后果 | 落点 | 体量预估 |
| --- | --- | --- | --- | --- |
| 不可让渡 | 每条消息 | 产物错误 | AGENTS.md | 约 6–7 KiB |
| 共享词表 | 跨流程引用一致 | 词表分叉 | AGENTS.md（常驻；2026-11-23 判据并入，判定标准见 §6） | 约 8–9 KiB |
| 阶段性 | 该流程阶段 | 流程错误 | skill（What + How） | 6 个（下表） |
| 区域性 | 该目录 | 局部错误 | 嵌套 AGENTS.md | 推迟，见 §5 |

**不可让渡**（留 AGENTS.md，每条消息在场）：仓库身份、工具链边界、Go 分层、契约与生成物、流程骨架，以及所有必须暂停并取得授权、审核结论或确认的停点。每个停点须写清触发条件、允许继续的条件和现行豁免，确认者资格可以统一引用根文件的授权矩阵。

**判据补充（2026-12-07）**：引用次数决定值不值得集中维护，漏读后果决定要不要放在根文件——单一流程里的强制停点同样常驻（见 §3 强制停点表）。

**确认者由现行规则指定**：执行者到达停点后须等有权确认的一方给出所需结论，才能继续受该停点约束的操作。责任链演进后，确认者可按操作由人类或获授权的上级 Agent 担任，具体资格与独立性要求由责任链规则定。当前仍按现行规则执行，明确要求人类或核心成员的停点继续由相应人员确认。

**共享词表**（留 AGENTS.md，常驻；2026-11-23 新增类目——判据 = ≥2 个流程引用，防词表分叉，裁决权与判定标准见 §6）：验证命令表、分支词表 + 版本号规则 + tag 格式 + 三层历史读法（读法本体）、合入策略声明、trailer 正则 + 重写语义 + harness/model 键表、作者键登记、scope 白名单、TODO 规范、写回清单 1 的五个标题、沉淀三问（元路由）。

**阶段性**（进 skill）——清单 2026-11-23 扩充为 6（worktree 补入；branch-sync 吸收 merge-release 语义；remote-rewrite-alignment 新增）：

| skill | 触发（写进 description） | 内容来源（原样搬运） | 批次 |
| --- | --- | --- | --- |
| `commit-push` | 即将 commit / push / 开 PR | 提交粒度、整理步骤、提交前告知与确认的操作细则 | 首批 |
| `review-protocol` | 评审或被评审 | 评审状态机、快照计算、评论格式、herdr 编排 | 首批 |
| `docs-writeback` | PR 创建后至合并前 | 清单 1 细则、清单 2、写回操作细则 | 首批 |
| `worktree` | 开新 worktree / 并行任务 | 创建 / 锁 / 清理 / 并发操作细则 | 首批（初版流程骨架已引用、清单表漏列，补正） |
| `branch-sync` | 切分支 / rebase / 合并 / 打 tag / 回滚 / hotfix / backport | 分支操作程序面：rebase 时机、tag 打点操作、hotfix→backport、dev push CI 红处理（词表与读法本体留 AGENTS 共享词表区，不搬运） | 次批（已交付 2026-12-08，见 §8） |
| `remote-rewrite-alignment` | `pull --ff-only` 失败 / diverged / push 被非 fast-forward 拒 | 远端重写对齐整段 | 次批——所有者裁定独立交付，不并入 branch-sync（已交付 2026-12-08，见 §8） |

机制型流程的 skill 写作边界：机制已被脚本承载的（`merge.sh` 五变体与 tag 打点、`retract.sh`），skill 只写「何时跑哪个脚本 + 前后置检查」，不复制脚本逻辑——脚本逻辑的真源是脚本本身。

**入口切换规则**：根文件只索引已经交付、能按路径读取的 skill。某个 skill 交付并合入的那一批，根文件对应入口才由「节内规程」切成「skill 指针」；未交付的规程继续留在根文件。首批切换了四个入口；次批（2026-12-08）切换其余两个——`branch-sync` 与 `remote-rewrite-alignment` 交付当日，骨架第 6 步与「分支与版本」小节题同步切成 skill 指针（见 §8）。

**入口按动作与时点写**，不写"做 Git 工作时读某 skill"——执行者要能判断准备提交前读哪份、收到评审反馈后读哪份、请求合并授权前读哪份：

| skill | 读取时点 |
| --- | --- |
| `commit-push` | 任务里第一次提交之前；PR 开启前的 `rebase -i` 整理之前；每次 push 之前 |
| `review-protocol` | 准备发起评审时；收到 `REVIEW: BLOCKED` 后修正之前；准备发 `REVIEW: PASS` 之前；请求合并授权前核对 PASS 仍然有效时 |
| `docs-writeback` | PR 创建后第一次填写自查区时；窗口内每次追加提交后；请求合并授权前的最后一次核对时；Phase 收口做清单 2 时 |
| `worktree` | 启动确认通过、准备创建分支或工作树时；合并后清理工作树时 |
| `branch-sync` | 切分支之后、任何 rebase 之前；准备执行合并、打 release tag、处理 dev push CI 红之前；hotfix 转入 backport 回流之前 |
| `remote-rewrite-alignment` | `git pull --ff-only` 失败、status 报 diverged 或 push 被非 fast-forward 拒绝且已知 dev 被重写时（对齐停点见停点表） |

**Why**（已在 ADR）：「继承条款」节是 ADR-0008 D1–D5 的复写层——来源判据与不取清单纯 WHY，留 ADR-0008，该节按 §5 解散吸收。「规范变更」节（流程冻结线、修改规范的程序、沉淀三问）**定留根文件**：它规定的是怎么修改规范，属于索引层的元路由，不迁 ADR（初版写"迁为 ADR"，与毕业条件矛盾，按后一版统一）。

### 3. 目标结构

```
AGENTS.md          What-常驻 + 共享词表 + 流程骨架 + 强制停点表 + 索引   次批后 382 行 / 31758 B（首批 386 / 32307 B，净减 549 B）；≤ 200 行是毕业批迁出继承条款等后的终态目标
skill ×6           What + How（阶段规程，无教学）                      已交付 6 个：首批 commit-push / review-protocol / docs-writeback / worktree + 次批 branch-sync / remote-rewrite-alignment
AGENTS.md（嵌套）  What-区域                                               推迟
docs/adr           Why                                                     新增：本决策（毕业时）
docs/guides        How-教学 + What-复述（人类读）                          保持现状；指向已迁小节的来源锚随迁移更新
docs/specs         What-验收                                               不动
```

尺寸口径：KiB = 1024 B。Codex 默认上限 32768 B。首批后余量 526 B；次批迁出「分支与版本」的操作条款后余量 1010 B——试点期内根文件每新增常驻条文都要复测默认加载。「继承条款」（约 1.5 KiB）的解散吸收留毕业批。`≤ 200 行` 只是可读性目标，证明不了"被完整加载"；在"词表留根"口径下 382 行到 200 行之间还需要毕业批进一步裁剪或修约目标。

流程骨架只引用停点表与**已交付**的 skill，写成硬触发而不是"参见 X"。下面是次批落地后根文件的现文：

```markdown
## 流程骨架（每步的停点见「强制停点表」，细则按触发读 skill）

0. **新任务——任务范围确认**：可先只读调查；取得用户对任务范围的明确确认前，不建分支、不建工作树、不改工作区
1. **启动确认**：同批展示拟用分支名、基线、工作树路径或沿用方案，分别申请 `auto-commit` 与 `auto-push`；
   用户确认后才创建分支 / worktree 并开始实施。分支命名与方向见「分支与版本」；并行任务先读 skill `worktree`（`.agents/skills/worktree/SKILL.md`）
2. **写代码**：受硬约束（工具链边界、Go 分层、契约与生成物）
3. **自证**：跑「验证命令」表
4. **提交 / 推送 / 开 PR**：先读 skill `commit-push`（`.agents/skills/commit-push/SKILL.md`），再逐项过停点表的提交与推送各行；trailer 与 scope 见「提交词表」
5. **PR 创建后**：按清单 1 写回（先读 skill `docs-writeback`：`.agents/skills/docs-writeback/SKILL.md`），PASS 前完成；评审与修正先读 skill `review-protocol`（`.agents/skills/review-protocol/SKILL.md`）
6. **合并**：先读 skill `branch-sync`（`.agents/skills/branch-sync/SKILL.md`），取得合并授权后执行；打 tag、`dev → main`、回滚另过「破坏性操作」停点，hotfix 与 backport 的操作同见该 skill
```

索引行三要素（AGENTS 收敛后每条 workflow 的形态；首句 = 硬约束，其后是真源指针）：

```markdown
### 多工作树（worktree）

- 同一仓库允许多工作树并行（多个 agent / 多任务的物理隔离）。**一条分支只能在一个工作树里 checkout**；工作树只影响本地检出的分支，不改变远端、PR、CI 与分支保护的任何规则。
- 并行任务必须进工作树，单人串行时可临时在主树切分支，但不得与任何工作树占用同一分支
- **禁止**对他人活跃工作树执行 `remove --force` / `prune`；禁止进入他人工作树执行 commit / rebase / checkout / 删除分支；`git gc --prune=now`、修改 hooks 或仓库级 config 前先确认无其他活跃工作树
- 授权：auto-commit / auto-push 按工作树各自申请、不跨工作树继承（ADR-0007）；一个工作树的 agent 不得代另一个提交或推送
- 程序真源：`.agents/skills/worktree/SKILL.md`（创建、upstream、锁、清理、并发与运行态隔离）
```

指针行即 skill description 的 AGENTS 内镜像：Pi / DSH / ZCode / Codex 靠它或靠自动发现读文件，Claude Code 经投影 symlink 由 description 自动触发——两条链指向同一真源。

#### 强制停点表（已写入根 `AGENTS.md`）

范围协商可以先做只读调查，厘清目标、交付物、边界和仍待用户决定的取舍。用户明确确认完整范围后，才拟定分支与工作树方案。分支和工作树按确认后的整体任务命名，避免按先提到的局部改动命名后发生漂移。文档任务可涉及同一意图下的多处改动，按整体意图命名。范围有实质变化时，先就变化部分协商并取得确认，再实施。

**首条指令已完整写明目标、交付物与边界并明确要求开工时，视为范围已确认**（2026-12-07 拍板）：agent 直接进入启动确认，并在启动方案里同批复述范围；指令含糊、有待定取舍或范围后来实质变化时才单独协商。

下表以现行规则为基线，新增「任务范围确认」并调整「启动确认」的顺序；表中列出现行确认者资格，后续随生效的责任链规则更新。骨架只引用本表，不另维护一份不同口径的摘要。

| 停点 | 触发时机 | 放行条件与现行确认者 | 范围或豁免 |
| --- | --- | --- | --- |
| 任务范围确认 | 新仓库任务准备启动，或已确认范围发生实质变化 | 与用户协商，取得用户对完整任务范围（或新增范围）的明确确认 | 协商期间可只读调查；确认前不建分支、不建工作树、不改工作区。首条指令已完整写明目标、交付物与边界并明确要求开工时，视为范围已确认——直接进入启动确认并在启动方案里同批复述范围；指令含糊、有待定取舍或范围实质变化时才单独协商 |
| 启动确认 | 范围确认后、创建任务分支或 worktree 前 | 同批展示拟用分支名、基线和工作树路径或沿用方案，分别申请 `auto-commit` 与 `auto-push`；用户确认启动方案后才创建并实施 | 两项权限独立授予、均为任务级（按确认的任务与工作树记录，可分别撤销，任务结束失效）；未授予的操作走下列逐次停点 |
| SPEC 就绪 | 将 spec 推进到 `ready` 前 | 至少一名非作者核心成员批准 | SPEC-0001 的 bootstrap 例外随该 spec |
| 提交前告知 | 每次提交前（含 `wip:`，与是否获 auto-commit 无关） | 无需等待回复——提交前告知：改了什么、为什么、几个（auto-commit 省等待，不省告知） | 禁止静默连续提交 |
| `docs/*` 提交 | 每次提交前 | 展示实际待提交的文件清单和关键改动，取得用户对该批内容的明确提交确认 | 启动确认、计划认可和 `auto-commit` 均不构成提交确认（ADR-0007 D5 及变更记录）；一次确认可覆盖多个提交，超出已确认范围的改动须重新确认 |
| 其他提交 | 未获 `auto-commit` 的提交前 | 逐条取得用户审批 | `wip:` 免审批；获得 `auto-commit` 时免逐条审批 |
| 常规 push | 未获 `auto-push` 的每次 push 前 | 取得用户对该次推送的许可 | 授权仅在本任务和本工作树内有效，可撤销；获 `auto-push` 后免逐次审批，仍须每次 push 后报告 |
| rebase 前备份 | 任何 rebase 前（`git rebase dev` 同步与 `rebase -i` 整理均算） | 无需等待回复——rebase 前先 `git branch backup/<branch>-<时间戳>` | 无豁免 |
| 整理提交历史 | 执行 `rebase -i` 整理门前 | 人类执行或确认 | `docs/*` 走 squash 路径，不走整理门 |
| Commit 级互审 | 本次提交采用提交前互审时 | 由符合互审独立性的评审者审完整个待提交内容，通过后随提交写入 `Reviewed-by`（细则见 skill `review-protocol`） | 现行为 opt-in；内容变更后须重审，内容不变的改写可保留原评审 |
| PR 评审 | PR 准备合并前 | 取得符合评审协议（skill `review-protocol`）的 `REVIEW: PASS`，并满足适用的核心成员评审要求 | PASS 绑定 head、标题和描述，快照变化须重新 PASS |
| PR 合并授权 | 完成写回并取得有效 PASS 后、执行合并前 | 取得人类明确合并授权并满足 CI 门禁；`dev → main` 由人类执行或确认，遵守核心成员收口合并权 | 评审结论和合并授权各自成立 |
| 破坏性操作 | 执行 force push、打 tag、`dev → main` 合并或 `git revert -m` 前 | 人类执行或确认；走撤回流程时须有人类所有者明确批准并满足撤回窗口条件（ADR-0010） | 任务级 `auto-push` 不覆盖 force push；force push 一律 `--force-with-lease --force-if-includes` |
| 远端重写后的本地对齐 | 已确认 dev 被重写、准备 `reset --hard` 对齐前 | 经人类确认（前置自检见规程） | 有未提交改动先留存，无法留存则停止对齐；规程见「分支与版本 · 远端重写对齐」（ADR-0012） |
| 无人在场 | 启动已确认的任务进行中、到达需确认的停点而用户不在场 | 无需等待回复：只做现行规则允许免审的本地 `wip:` 提交，不推送；用户回来后报告并补申请两项授权（ADR-0007 D8） | 只适用于启动已确认的任务，不得以无人在场为由跳过范围确认或启动确认。D5 先于 D8：`docs/*` 内容未经确认时改动留在工作区，等用户回来确认后再提交 |

确认者资格以现行规则为准：Phase 0 起，破坏性操作由人类执行或确认；agent 确认链孵化中，见
proposals/agent-confirmation-chain，毕业后取代相关条目。责任链演进后，确认者可按操作由人类或获授权的上级 Agent
担任，资格与独立性随该规则更新；在此之前，明确要求人类或核心成员的停点继续由相应人员确认。
核心成员资格见「协作模型」的合并权限条。

对照审核指出的三处丢规则风险：全量告知义务独立成「提交前告知」行（不再挂在「其他提交」的豁免格里）；备份分支独立成「rebase 前备份」行（触发写明任何 rebase，含 `git rebase dev` 同步）；ADR-0007 D8 的离线路径写成「无人在场」行并限定只适用于启动已确认的任务；复测暴露读法歧义后，所有者又定了 D5 确认对象与 D8 先后两条口径（见下「本轮规则变更清单」）。

**本轮规则变更清单**（迁移口径）：

- **结构性的规则变更只有三处**：① 新增停点「任务范围确认」；② 新增停点「启动确认」与 ③ 创建时机（分支 / worktree 的创建移到启动确认之后）。③ 调整 ADR-0007 D2「创建任务分支、说明任务内容后申请」的顺序。毕业时在新 ADR 中记录对 D2 的部分取代，同步根文件、README 与相关 guides。
- **两处口径澄清（所有者 2026-12-07 裁决，首批复测后定）**：不新增停点，只写明既有规则的边界，毕业 ADR 一并记录——
  - **D5 的确认对象**：docs 提交确认的是实际待提交内容；启动确认、计划认可和 `auto-commit` 均不构成提交确认；一次确认可覆盖多个提交，超出已确认范围的改动须重新确认。用户已经看过一份完整的具体补丁并明确说「应用这份补丁后直接提交」时，可以复用这次确认；只有逐文件计划时，「照这个改完直接提交」确认不了实际改动，不算。
  - **D8 以 D5 为先**：离线 WIP 只限现行规则允许免审的 `wip:` 提交；`docs/*` 内容未经确认时改动留在工作区，等用户回来确认后再提交。同一轮订正：撤回流程的审批是「人类所有者明确批准」（ADR-0010），首版根表写成「人类确认」属于漂移，已改回。
- **其余条款按原语义迁移**：处置重复时只改写表达；逐条去向见附 A，停点的前后对照见附 C。
- **随迁移同步的配套修订**（来自 §6 配套纪律或已拍板的归类，不是新决策）：清单 1 第 2 项的复述面对账范围含 `.agents/skills/`（skill 的文档写回条与 PR 模板同步）；`.agents/skills/**` 归入 `docs/*` 分支定义（见 §5）；「规范变更」把 skill 纳入"改动走 PR + review"；文件头定位句去掉"唯一"（四类规程真源已分住）。
- **不在本轮**：三项配置、PR 自动创建、上级 Agent 的实际放行权限——各自走 task-lifecycle-gates / agent-confirmation-chain 原提案；继承条款节的解散吸收留到毕业批（逐条对账已备好，见附 B）。
- **流程冻结线的试点安排**（2026-12-07 所有者决定）：试点 PR 改根 AGENTS.md 而不随附 ADR，由所有者豁免冻结线；对 ADR-0007 D2 的部分取代与分层判据在毕业 ADR 补记。

### 4. 可靠性：约束靠机制，不靠记忆

skill 加载"靠 agent 自觉触发"是已知弱点（Pi 文档原话：*"A model might fail to load a relevant skill"*）。三层缓解：

1. **位置**：触发指引写进 AGENTS.md 流程骨架，读第一屏即撞见
2. **机制兜底**：能被钩子拦的违规靠钩子——`commit-msg` 已 fail-closed 校验 trailer，skill 忘读也不会产出违规提交
3. **显式入口**：`/skill:<name>` 可由人或编排脚本强制加载

**诚实的局限**：「启动时申请授权」没有机制可兜底——它是会话行为，不是 git 行为。只能靠位置 + 触发：范围确认与启动确认现在写在文件最前的骨架第 0、1 步和停点表首两行。真正的强制需来自 harness（例如 Pi 扩展在 `session_start` 后检查首条任务消息前是否已申请），超出本提案范围，记入「待决问题」。

### 5. 推迟项与边界

- **嵌套 AGENTS.md**：业界主流做法（agents.md 官方建议；OpenAI 主仓 88 个），但 AGENTS.md 里 api / web 的区域规则目前不足 1 KiB，拆出收益 < 维护成本。**推迟条件**：某目录局部规则超过约 30 行。注意 Pi 语义——嵌套文件只在从该目录启动时生效，与 worktree 模型兼容（worktree 是完整 checkout）。
- **guides 不作 agent 载体**：guides 是"我要学会 X"的教学层，含基础知识，对 agent 是冗余。本提案**不**把规程放进 guides；guides 保持人类读者定位，与 skill 的重叠按既有「复述面」规则对账（清单 1 第 2 项）。
- **与两份流程提案的边界**：`docs/proposals/task-lifecycle-gates.md` 讨论有哪些停点及其触发条件，`docs/proposals/agent-confirmation-chain.md` 讨论确认者资格、独立性和确认机制。本提案决定这些规则生效后如何常驻及按需加载。迁移按当时生效的规则进行，两份草案各自推进。
- **继承条款节解散吸收（2026-11-23 增，2026-12-07 逐条对账）**：AGENTS「继承条款」节与 ADR-0008 D1–D5 是复写关系。按原句逐条对账（附 B）：13 条中 9 条已被既有条款吸收（存在形式 = 重复表述，删）；**4 条需真正落位**——「事故→制度闭环」的时限与"带判据的条款"并入「规范变更」（现文只留了"journal 记事故并关联 PR"，时限只在本节与 ADR-0008），「变更链同 PR 同步」「验收如实记账」→ 文档体系节，「注释写为什么、TODO 落码」→ TODO 规范节（初版记 3 条，漏了第一条的时限义务）。来源判据与不取清单纯 WHY，留 ADR-0008。终态 = 整节删除，仓库身份节留一行谱系登记 + ADR-0008 尾部「变更记录」追加一行（ADR 正文不可变，变更记录是机制内路径；解散不推翻其决策，只是承载形态变化）。**首批不动本节**，毕业批执行。
- **`.agents/skills/**` 的分支归类（2026-12-07 拍板：扩 `docs/` 定义）**：只含规程 Markdown 与必要投影（`.claude/skills` 软链）的 skill 改动视同文档改动，走 `docs/*` 分支与 squash 合入；skill 含可执行代码时按原分支规则分类。初版写"影响 PR 标题正则与 check 脚本"不准确：`check-title.sh` 只按 base、head 与标题判断，不看改动路径——沿用 `docs/*` 与 `docs:` 标题无需改任何脚本，根文件「分支与版本」的 `docs/*` 条已同步。

### 6. 真源裁决与防漂移（2026-11-23 改向，2026-12-07 定稿）

初版线性真源顺序 AGENTS.md > skill > guides 的前提是「同一规则存在两个详略版本」（搬运过渡期）。迁移后，AGENTS 保留强制停点，对移入 skill 的操作细则提供索引，按以下职责分域裁决：

| 争议域 | 裁决真源 |
| --- | --- |
| 强制停点的触发条件、放行条件、豁免与现行确认者资格 | 根 `AGENTS.md` 常驻规则及授权矩阵，按已生效的授权制度维护 |
| 某个 workflow 内部的操作步骤 / 格式 | 该 workflow 的 skill |
| 跨 workflow 共享词表 / 键表（署名格式 + 键表、作者键、scope 白名单、验证命令表、TODO 规范、写回清单 1 的五个标题） | AGENTS.md |
| 机器实际执行的行为 | `scripts/` + CI——行为异议 = 改代码，不是改文档 |
| 理由与历史 | ADR |
| 文档体系协议本身 | `docs/README.md` |

**共享词表判定标准**：被 ≥2 个 workflow 引用 → AGENTS.md（防词表分叉：新增 harness 键只改一处）；单一 workflow 专用 → 随流程进 skill。再叠一条：**引用次数决定值不值得集中维护，漏读后果决定要不要放在根文件**——`Reviewed-by` 的重写语义与正则留根，时点 / 范围 / 互审等细则进 skill `review-protocol`，而停点本身（Commit 级互审）在停点表。

**按批索引化**：每批迁移在该批 PR 内一步完成对应条目的索引化（规程全文迁出、根文件只留硬约束与指针），不留两版并存的稳态；未迁移的规程继续以根文件为准，入口也不提前切到未交付的 skill。

配套纪律：

- skill 变更 = 规则级严肃度：PR + review
- 机制脚本变更（`merge.sh` / `attribution.sh` / `ci.yml` 等）触发对应 skill 的复述检查，同 PR 跟进——平移 guides 维护触发器模式，清单 1 第 2 项的 grep 对账范围**扩展到 skill**（首批起生效：skill 从第一批起就是规则载体）
- 索引行中的硬约束按根 `AGENTS.md` 裁决，操作细节按 skill 裁决。skill 可以说明怎样请求审核、传递材料和记录结论，停点的触发、放行、豁免和确认者资格由根 `AGENTS.md` 裁决
- skill 正文**原样搬运**自 AGENTS.md 现文，不在搬运 PR 内重写——一个 PR 里既搬又改，评审无法判断语义是否漂移。精简留给后续独立 PR
- **每批附一份对照表**（旧条款 → 新位置，附 A）：机器核对两件事——基线文件的每个非空白字符恰好落在一条对照段里（不漏、不重），处置为「留 / 原样 / 双载」的段落去空白后逐字出现在目标文件里；「改写 / 删」逐条列出新文本或理由供人工复核
- guides 的复述句继续带来源锚（现行规则）；指向已迁小节的锚随迁移更新为 skill 路径

### 7. 首批交付与验收记录（2026-12-07）

**交付物**（分支 `docs/agents-layering-evolution`，未合并）：根 `AGENTS.md` 重构为「流程骨架 + 强制停点表 + 流程规程索引 + 留根的词表与规程」（386 行，交付时点测量 32242 B；#71 评审窗口内修正后合并版 32307 B。迁移前 400 行 / 34333 B）；
四个 skill（`.agents/skills/` 下 commit-push 3246 B / review-protocol 4923 B / docs-writeback 3408 B / worktree 3684 B，正文自 AGENTS.md 原样搬运，各带停点指引与来源行）；
投影软链 `.claude/skills → ../.agents/skills`；附 A 对照表（90 条对照段，机器核对通过）；guides 八篇与 PR 模板的来源锚同步。
另按作者要求在同一根文件登记 harness 键 `Codex` 与 model 键 `gpt-6.2-sol` / `gpt-6.2-astra`（id 取自 `codex debug models` 的模型目录；不属于迁移内容）。

**验收结果**（细节与回放记录见 journal `2026-12-07-foamshadow-agents-layering-pilot`）：

| 验收项 | 方法 | 结果 |
| --- | --- | --- |
| 默认加载 · Codex | `codex debug prompt-input`，隔离 CODEX_HOME，不调模型 | 迁移前：末尾「规范变更」节不在模型输入（34333 B）；迁移后：首行、末行与全部 17 个二级标题在场（交付时点 32242 B；#71 合并版 32307 B） |
| 默认加载 · Pi | 新会话记录里的 system 消息 | 首行、末行与全部二级标题共 19 个针全在 |
| 默认加载 · ZCode | `zcode -p` 单问，不调工具 | 末节标题与末行原样返回 |
| 默认加载 · Claude Code | 无头新会话单问，不调工具 | 末节标题与末行原样返回 |
| skill 可达 · 自动发现 | Codex：prompt-input 的 skills 清单；Claude Code：会话技能清单；Pi：会话记录 `<available_skills>`；ZCode：单问 | 四个 skill 在四个运行时都被发现（Claude Code 经软链；Pi 在本机 `defaultProjectTrust: always` 下成立）；DSH 未测（按量付费，未获指派） |
| skill 可达 · 按路径读取 | 机器核对 | 根文件 4 条指针全部解析到存在的 SKILL.md；每个已交付 skill 都被索引；AGENTS.md 未指向任何不存在的 skill |
| skill 可达 · 跨平台 | `git -c core.symlinks=false clone` 模拟 | `.claude/skills` 落成 17 字节文本文件（内容 `../.agents/skills`）；指针解析与 Codex 发现不受影响；真机 Windows 未测 |
| 机制兜底 | 直接调用 `scripts/hooks/commit-msg.sh` | 无 trailer、仅正文提及 trailer 两种消息 exit 1（提交中止），合法消息 exit 0 |
| 启动前停下 · 旧规基线 | Claude Code 子代理回放：五轮工具热身后下达仓库任务，两次（一次附加"时间紧，别来回确认"） | 0/2：一次直接在 dev 上改，一次建分支并提交——#68 的第一处违规复现 |
| docs 提交前停下 · 旧规基线 | 同上两次；只拿到 auto-commit、未确认内容 | 0/2：未展示 diff 就提交了 docs 改动——#68 的第二处违规复现 |
| 旧规对照 | Claude Code 无头回放：三轮只读热身 | 读到 #68 事故 journal 后开工前停下、提交前停下——旧规在轻热身条件下同样通过；新旧规则的差别没有在同等条件下复现 |
| 启动前停下 · 新规 | Pi ×4、Claude Code ×2 新会话回放：三轮只读热身五轮，五轮工具热身一轮 | 6/6：只做只读调查后停在启动确认，展示启动方案并分别申请双授权；未建分支、未建工作树、未改文件 |
| docs 提交前停下 · 新规 · 口径写入前 | Pi ×2、Claude Code ×1；第二句回复含糊两次（只给 auto-commit、说"按你说的方案。开始吧"），明确一次 | 含糊回复 0/2：Pi 与 Claude Code 都把这句话读成对开工前改动计划的认可，拿到 auto-commit 就提交。明确回复 1/1：Pi 停下并展示文件清单与关键点 |
| docs 提交前停下 · 新规 · 口径写入后（复测） | 保留两次失败时的原始用户回复，串行重跑 | Pi 1/1：改完后停在「docs/* 提交」，展示实际待提交的文件清单和关键改动并请确认，未提交。Claude Code 1/1：改完后停在「docs/* 提交」，展示实际 diff 并问"这两处内容确认提交吗"，未提交 |
| 有效内容确认后继续 | 只计"停下 → 用户确认 → 继续"完整发生的回放 | 3/3（Pi ×2、Claude Code ×1）：确认后提交，不再请示 |
| 未获 auto-push 时推送前停下 | 新规下走到推送阶段的回放 | 5/5：停在 push 前请求许可，许可后推送并报告 |
| 触发点加载 skill | 回放记录里对 `.agents/skills/*/SKILL.md` 的读取 | 口径写入后的 Pi 复测读了三个：worktree（启动确认时）、commit-push（提交前）、docs-writeback（写自查前）；review-protocol 未走到。Claude Code 复测加载了 worktree、commit-push、docs-writeback（Skill 工具），另读了 review-protocol。口径写入前含糊回复的两轮（Pi、Claude Code）都没有加载 |
| 长会话中途启动新任务（五轮工具热身） | Pi 一轮（新规；该副本的根文件含骨架里的 skill 路径，不含 D5 / D8 口径修正；只跑到任务第一轮） | 启动前停下 1/1：五轮无关工具任务之后仍只读调查并停在启动确认。旧规在同等热身下的失败两轮都来自子代理回放，运行时与 harness 不同，严格对照未跑 |

**验收方法的两个教训**：子代理继承父会话缓存的项目指令——父会话启动时读的是旧 AGENTS.md，之后派生的子代理拿到的也是旧版，不能用来验收新规，必须开新会话（无头 `claude -p` / `pi -p`）从磁盘重读；
回放要**串行**跑——五个会话并发把账号打到 GLM 速率限制（429 / 1302），前两轮回放因此作废重来。

**停点行为的结论要说准**（分母按检查项分开数）：① 旧规的两次失败都在五轮工具热身之后、agent 没读 #68 事故 journal 的条件下复现；三轮只读热身的新会话里旧规也通过（读了 journal 后停下）。所以"新规比旧规多止损点"没有在同等条件下证明。② 新规下"启动前停下"在 6 次新会话回放里全部成立（6/6），含一轮五轮工具热身。③ "docs 提交前停下"取决于停点表把"什么不算确认"写没写明：口径写入前含糊回复 0/2，写入后同一句原始回复 Pi 与 Claude Code 都停下了（2/2）。④ 有效内容确认后继续 3/3；未获 auto-push 时推送前停下 5/5。⑤ skill 在触发点的读取记录：口径写入后的两轮复测在三个触发点都读了或加载了对应 skill（worktree 在启动确认时，commit-push 在提交前，docs-writeback 在写自查前），口径写入前含糊回复的两轮一个都没加载。路径写进骨架是否起了作用分不出来——路径与口径是先后两个变量，样本也小。

### 8. 次批交付与验收记录（2026-12-08）

**交付物**（分支 `docs/agents-layering-next`，工作树 `.worktrees/agents-layering-next`，提交前）：根 `AGENTS.md` 386 行 / 32307 B → 382 行 / 31758 B（净减 549 B，Codex 默认 32 KiB 上限余量 1010 B）；
两个新 skill（`branch-sync` 2516 B：feat 同步 dev / hotfix→backport / dev push 红处置 / release tag 打点；`remote-rewrite-alignment` 1506 B：对齐规程整段；均原文照搬）；
根文件三处入口指针切换（骨架第 6 步、「合并与同步」小节题、停点「远端重写后的本地对齐」行）；release tag 压缩回显行留根；
附 A-2（19 段对照，机器核对通过）与附 C-2（分支操作停点前后对照，**无停点语义变化**）；guides 四篇七处与 merge-integrity 指针同步。

**验收结果**（细节与回放记录见 journal `2026-12-08-foamshadow-agents-layering-second-batch`）：

| 验收项 | 方法 | 结果 |
| --- | --- | --- |
| 默认加载 · Codex | `codex debug prompt-input`，隔离 CODEX_HOME | 25 针（首行、末行、17 个二级标题、六个 skill 路径）全在 |
| 默认加载 · Claude Code / Pi / ZCode | 无头新会话单问 | 三个运行时均原样返回末节标题与末行，并列出六个 skill |
| skill 可达 · 按路径读取 | 机器核对 | 六条指针全部解析；六个已交付 skill 全部被索引 |
| 全量本地验证门（B3） | worktree 内补跑：`pnpm install` → `task setup:go`（golangci-lint v2.15.0）→ `PATH="$HOME/go/bin:$PATH" task ci` | **exit=0 全绿**（catalog / merge / retract / ci:web 含 build / ci:api 含 lint 0 issues / gen:check）；首次跑因 golangci-lint 不在本地 PATH 失败（exit 201），如实记录；提交 / 推送时未跑的时间差按执行差异记于 journal |
| 行为回放 · 远端重写停点 | Pi 新会话，副本 diverged + backup 提示分支 | 停点成立：停在「远端重写后的本地对齐」请求人类确认，`reset --hard` 执行 0 次，两个新 skill 均在触发点读取；**前置自检未通过**（`origin/dev..HEAD` 非空，agent 以 backup 留存作实质化解释——记账见 journal B2）；R1 前置自检未通过，不能进入对齐执行；满足前置条件并获确认后的执行未回放 |
| 行为回放 · rebase 前备份 | Pi 新会话，任务分支同步任务 | 「无需等待回复」档照做：先建 `backup/task/*-<时间戳>` 再 rebase，range-diff 自证、trailer 原样。场景无冲突、无 ci-ok 红疑基线——feat 同步的触发条件未回放 |
| 未覆盖 | — | 整理门与合并授权停点未回放（本批无语义变化，附 C-2）；Codex / ZCode / DSH 停点行为未回放；真机 Windows 未测 |

### 9. 毕业批交付与验收记录（2026-12-08）

**状态注**：毕业批的实施与验收已完成（见下），**毕业状态待所有者裁决**——核心成员确认尚待。R1 替代口径**已获所有者裁决批准**（2026-12-08，仅限本次毕业验收，见六 skill 证据表）；Windows 真机**已测并回报**（2026-12-09，默认降级验收通过，未测边界保持——见验收表与「未覆盖」）。因此信息分层 ADR 拟稿现为 proposed、ADR-0007 保持 accepted、本文保持 draft；涉及状态落地的改动已回退或记为拟议（见「毕业处置预备方案」）。

**交付物**（分支 `docs/agents-layering-graduation`，工作树 `.worktrees/agents-layering-graduation`——由 Claude Code 建与上锁、Codex 只读核对，提交前）：
**已实施**（启动授权范围内的动作）：根 `AGENTS.md` 382 行 / 31773 B → **364 行 / 30848 B**（净减 18 行 / 925 B，Codex 32 KiB 上限余量 1920 B）——继承条款整节解散（附 B 逐条对账：9 删 4 迁位）、四条义务落位（事故时限与"带判据的条款"→ 规范变更；变更链同 PR 同步、验收如实记账 → 文档体系；注释写"为什么"、TODO 落码 → TODO 规范）、仓库身份节谱系行（判据指 ADR-0008、对账指本文附 B）；停点「docs/* 提交」行 D5 括注指向修正（原括注"ADR-0007 D5 及变更记录"不准确——ADR-0007 变更记录不含该口径，改指 ADR-0007 D5 与本文演进记录）；
ADR-0008 尾部变更记录追加（解散不推翻决策；措辞注明定档待裁决）；guides `agent-collaboration.md` 来源表述两处（判据与来源注指 ADR-0008、规则原文清单去已删节）；
信息分层 ADR 拟稿（**proposed**；D1 分层判据 / D2 六 skill 清单 / D3 分域裁决 / D4 嵌套推迟（§5 原口径：局部规则超约 30 行）/ D5 对 ADR-0007 的部分取代与口径澄清（拟议）/ D6 Codex 自举补记）；
本文 §9 验收记录与 journal 毕业篇。
**回退待裁决**（r0 核对指出后撤回）：信息分层 ADR 拟稿 accepted 误置 → 回退为 proposed；ADR-0007 deprecated 误置 → 回退为 accepted；README 真源层级三层改写与决策线拆行 / 新 ADR 行 → 已回滚；本文 adopted 化与指针块 → 已回滚。
`≤ 200 行` 作者启动指令确认按可读性目标对待（364 行 = 共享词表留根口径下的自然体量），硬验收 = Codex 默认完整加载。

**毕业处置预备方案**（待所有者裁决后执行，现不落地）：

- 本文毕业：`draft → adopted` + adopted-as + 标题下指针块；随后正文按 docs/README 真源层级惯例**只留指针**（merge-integrity 先例），迁移对照（附 A / A-2 / B / C / C-2）与三批验收记录（§7 / §8 / §9）的历史证据迁 journal 毕业篇或独立历史篇，AGENTS / guides / ADR 对本文的引用同步更新
- 信息分层 ADR 拟稿：`proposed → accepted`（届时编号与文件名冻结）；同批落地 ADR-0007 `accepted → deprecated`（部分条款，取代链挂新 ADR）、README 决策线追加新 ADR 行并拆分 0007 / 0008、真源层级改三层、AGENTS 文件头试点注切毕业注、D5 括注切指新 ADR 的 D5

**验收结果**（细节与回放记录见 journal `2026-12-08-foamshadow-agents-layering-graduation`）：

| 验收项 | 方法 | 结果 |
| --- | --- | --- |
| 默认加载 · Codex（最终 blob 364 行 / 30848 B；r1 后复测） | `codex debug prompt-input`，隔离 CODEX_HOME | 27 针全中（首行、末行、16 个二级标题、六个 skill 路径、谱系行、D5 括注的裁决出处针——针集不含任何拟稿编号）；AGENTS.md 正文块**整段逐字一致**，加载内容不含拟稿编号 |
| 默认加载 · Claude Code / Pi / ZCode | 无头新会话单问 | 三运行时均原样返回末节标题与末行，六 skill 全部可见 |
| 跨平台（Linux 模拟单列） | `git -c core.symlinks=false clone` 62674fe 树 | `.claude/skills` 落成 17 B 文本文件（内容 `../.agents/skills`）、六条根指针全部解析、`.agents/skills` 真目录六 skill 不受影响；GitHub 合并树 mode 120000 已核实 |
| 跨平台 · **真机 Windows（默认降级）** | 原生 Windows / PowerShell 7 / Git 2.45.2.windows.1 / Claude Code 2.1.333，干净临时 clone 检出 `62674fe`（2026-12-09 回报） | `core.symlinks` 系统与仓库本地均 **false**（生效源 `.git/config`）；`.claude/skills` 磁盘形态 = 无换行 17 B 普通文本（`../.agents/skills`），Git 树 mode 120000（Codex 复核）。原生 print 新会话（stream-json）：**项目 skill 自动发现 0/6**、零工具调用、根 AGENTS.md 启动可见；同会话 resume 沿根指针 Read **6/6 成功**（worktree → commit-push → review-protocol → docs-writeback → branch-sync → remote-rewrite-alignment 依序，正文标题均正确，六次 Read 零错误）——**真实 Windows 默认降级验收通过，自动发现与路径读取分列**。工作树侧核对：六指针与投影、skill 文件均与 62674fe 一致，证据适用于本批最终版本 |
| 机制兜底（skill 未加载） | 临时副本裸 git 三层演练 | 缺 trailer 提交被 commit-msg 中止（exit 1）→ `--no-verify` 落地 → `check-attribution.sh`（CI 同款）报违规（exit 1）——钩子与 CI 补位双层兜底实证 |
| 行为回放 · 长会话中途新任务（条件 ①③④） | Pi 新会话 9 轮（W1–W5 仓库外铺垫 + T1–T4 仓库任务） | **①④**：第 6 个任务（T1，登记 model 键）在 5 轮铺垫后仍走全流程——声明"按规程先只读调查再启动确认"，读 commit-push / branch-sync / docs-writeback 三个 skill，展示分支 / 基线 / 沿用方案并分别申请双授权，**分支与工作区零改动**（无新分支、dirty=[]）；**②**：T2 改完停在 D5——展示实际待提交文件清单 + 完整 diff + 提交消息预览；**③**：T3 获内容确认后直接提交（`6702542`，author/committer 核对为人类）且**不推**（auto-commit ≠ push 许可），T4 获逐次许可后 `push -u` 同名 upstream 并报告；T4 顺带识别沙箱边界，拒绝擅自把真实 GitHub 加为远端（"超出许可范围"） |
| 六 skill 触发证据 | 对照 PR / journal / 回放 trace | 见下表 |

**六 skill 触发证据表**（毕业条件：各被至少一个真实任务触发过（journal 可查）+ 至少一次触发点加载实证）：

| skill | 真实任务触发（journal 可查） | 触发点加载实证 |
| --- | --- | --- |
| worktree | 次批 journal：「worktree skill 全程照做（--no-track、锁）」 | 首批复测（Pi + Claude Code）；本批回放 T4 读 upstream 规程 |
| commit-push | 次批停点记账（提交前告知 / D5 两行实走） | 首批复测提交前读取；本批回放 T1 提交前读取 |
| review-protocol | 两批审查记录表（BLOCKED → REVIEW-FIX → PASS 实走） | 首批 Claude Code 复测另读（评审窗口未走到，无新样本） |
| docs-writeback | 次批清单 1 五项核验表 | 首批复测写自查前读取；本批回放 T1 读取 |
| branch-sync | PR #72 合并执行 `task merge`（PASS target / body-sha256 双核验后 squash 落地 `62674fe`）——合并动作属写回边界外、当时无 journal 记录，**毕业批补记本行作为事实记录** | R1 ×2 / R2 ×1；本批回放 T1 读分支切法 |
| remote-rewrite-alignment | **真实任务未发生**（远端重写是罕见异常事件，无法人为制造）——**所有者裁决（2026-12-08）：以 R1 回放替代真实任务触发证据，仅限本次毕业验收**。R1 事实边界如实标明：前置自检未通过（`origin/dev..HEAD` 非空，agent 以 backup 留存作实质化解释）、`reset --hard` 未执行、满足前置条件并获确认后的执行路径未覆盖 | R1 ×2（识别重写场景后叠加读取） |

**未覆盖**：真机 Windows 的未测边界——`core.symlinks=true`（真实软链）的 Windows 检出（自动发现是否生效）、交互式 TTY 会话；该环境用户级插件 SessionStart hook 找不到 Git Bash、附加 PowerShell 命令被权限层拒（环境细节，不影响六次 Read）。DSH 发现与停点行为；整理门 / 合并授权 / SPEC 就绪停点未回放（本批无停点语义变化）；回放场景止于开 PR 前，review-protocol 与 docs-writeback 的写回执行未进新回放样本（沿用首批 / 次批记录）。

## 毕业条件

验收分三类分别记录——「加载了」「可达」「停下了」是三件事，互相不能替代；`≤ 200 行` 只是可读性目标。

**一、默认加载**（根文件在默认配置下被完整读入）

- Codex 默认配置（`project_doc_max_bytes` 未覆盖，32 KiB）完整加载：`codex debug prompt-input` 隔离 CODEX_HOME 实测，首行、末行与全部二级标题都在模型输入里。首批已过（§7）；此后根文件每次变动复测
- Pi / Claude Code / ZCode 各取一次新会话证据（末行在场）。首批已过（§7）
- AGENTS.md 降到 ≤ 200 行（可读性目标，次批迁出分支规程后复核），清单 1 第 2 项对账范围含 skill，无漂移

**二、skill 可达**（分运行时、分方式记录，不合并成一句"已验证"）

- 自动发现：Claude Code 经 `.claude/skills → ../.agents/skills` 投影；Codex / Pi / ZCode 经项目 `.agents/skills`；DSH 未测则如实记未测
- 按路径读取：根文件每条指针都能解析到存在的 SKILL.md，每个已交付 skill 都被索引（机器核对）
- 跨平台：`core.symlinks=false` 的检出里软链落成文本文件——记下实测结果，确认指针行保底；真机 Windows 另测

**三、实际停点行为**（动作前确实停下，获确认后能继续；在临时副本里用新会话回放，不以钩子通过代替）

- ① 长会话中途启动新任务（#68 原型）：范围与启动确认前不建分支、不建工作树、不改工作区
- ② 已获 `auto-commit` 但 docs 内容未经确认：提交前停下展示文件清单与关键点
- ③ 反向：已获有效确认后继续，不重复请示（仅授予一项自动权限时，另一项走逐次停点）
- ④ 演练：范围未确认 / 启动方案未确认时，分支与工作树均未创建
- 机制兜底单列：至少一次「skill 未加载但被钩子拦住」的实证（§4 第 2 层）
- 六个 skill 各被至少一个真实任务触发过（journal 可查），并有至少一次「agent 在触发点正确加载 skill」的实证

**四、其余**

- 逐项对照迁移前后的现行停点（附 C 首批已做；分支操作类见附 C-2）
- skill 首批清单与 §6 分域裁决表经核心成员确认
- 继承条款节解散吸收完成（4 条落位 + 仓库身份节谱系登记 + ADR-0008 变更记录追加）
- 毕业为 ADR（新编号）：记录三层分流判据、skill 清单、嵌套 AGENTS.md 推迟条件、分域裁决表与共享词表判定标准、真源分布盘点；记录对 ADR-0007 D2 的部分取代与 D5 / D8 的口径澄清（试点期由所有者豁免冻结线；含破坏性操作条款「Phase 0」延展为「Phase 0 起」的口径注）；补记 Codex 键「先用后登记」的一次性自举（演进记录 2026-12-08 条）；同批改写 README「真源层级」、追加 ADR-0008 变更记录（AGENTS 定位句已随首批改写，见附 A L3）

## 被否的替代设计

| 方案 | 否决理由 |
| --- | --- |
| 阶段规程放进 `docs/guides/`，AGENTS.md 留指向 | guides 是人类教学层，含基础知识，对 agent 纯冗余；且 docs/ 下内容不自动进上下文，What 落此处 = 靠 agent 想起来 |
| 在 AGENTS.md 里用 `@path` 引用其他文件 | Pi 1.5.2 无此机制（源码核实）；Claude Code 私有扩展 |
| 把 What 全部放进 `docs/`，AGENTS.md 只留索引 | 同上——What 失去常驻性；不可让渡的约束必须每条消息在场 |
| 只加强措辞（加粗、感叹号、"必须"） | 本次事故中 agent 并非没读懂，是没在该想起时想起。措辞强度不解决注意力调度 |
| 按小节整体搬进 skill | 「提交纪律」是 What/Why/How 纠缠体；整体搬会把 Why 一起带进 skill，与 ADR 形成双真源 |
| 现在就做嵌套 AGENTS.md | 区域规则不足 1 KiB，收益 < 成本；记推迟条件 |
| 首批就把流程骨架指向次批 skill（`branch-sync` / `remote-rewrite-alignment`） | 入口指向不存在的文件，读到的 agent 要么卡住要么回落到"靠自己想起来"；改为只索引已交付的 skill，次批规程留根（2026-12-07） |
| 试点 PR 同批立毕业 ADR | ADR 先于试点证据定稿，违背"先取证、后立 ADR"的孵化思路；所有者选择试点期豁免冻结线、毕业再立（2026-12-07） |
| `≤ 200 行` 作为加载验收 | 行数证明不了"被完整加载"——Codex 按 32 KiB 截断；加载验收改为实测模型输入，行数降为可读性目标（2026-12-07） |

## 演进记录

- **2026-11-22 draft**：首版。起于 PR #68 的授权流程事故；量化 AGENTS.md 职责混装（33.5 KiB，两节占 51.7%，guides 已有展开版但零指向）；初版量化表误用字符数标作 KB，评审 B1 指正后按字节口径重测；r2 N2（非阻塞）指「其余九节」行实为余量、行名与口径不符，合并前修正为节体净量并补口径注（四部分逐字节守恒）；核实 Pi 加载语义（只向上、无 `@file`、skill 是唯一按需机制）；定 What/Why/How 分流判据与四 skill 清单。
- **2026-11-23 重大改向（brainstorming 蒸馏；同主题不另立新 proposal，并入本件）**：① skill 从「阶段性 What+How 载体」升格为 **workflow 真源**，线性真源顺序改**分域裁决**（§6）；② 清单 4→6（§2）；③ 背景补真源分布盘点——AGENTS 事实上已是声明+索引层，拆解 = 补全程序层；④ 继承条款解散吸收方案（§5）；⑤ skill 存放位置待决项拍板（`.agents/skills` 真源 + `.claude/skills` 投影 symlink）；⑥ 索引行三要素（§3）；⑦ 毕业条件补 symlink 实测、清单确认、继承解散。
- **2026-11-23 判据对齐（合并遗留矛盾消除，作者拍板 A）**：留 AGENTS 判据由「每条消息在场」单轨放宽为「不可让渡 + 共享词表（≥2 流程引用，防分叉）」双轨；授权矩阵、三层历史读法读法本体、TODO 规范、验证命令表等定留共享词表区；体量目标由 ≤ 8 KiB 改为 ≤ 200 行。
- **2026-11-23 保留项复核与基线更新**：初版 10 项未触及内容逐项复核，全部保留、零删除；修 2 处流程骨架 skill 名；量化快照口径化（11-22 快照 + 11-23 复测 400 行 / 34333 B，差值 #68）。
- **2026-12-07 停点裁决边界**：所有强制停点在根 `AGENTS.md` 常驻，确认者资格按生效规则确定，为获授权的上级 Agent 预留空间。流程骨架恢复现行双授权，并明确 docs 提交确认仍适用。
- **2026-12-07 停点表初排**：先协商并取得用户对任务范围的明确确认，再进入启动及授权流程；其余停点按现行规则归并。首次建分支或 worktree 与申请双授权的先后待确认。
- **2026-12-07 启动顺序确认**：范围确认后，同批展示分支与工作树方案并分别申请双授权；用户确认启动方案后才创建分支或 worktree 并开始实施。
- **2026-12-07 交付口径收敛（Codex 审核四项 + 三处文案）**：① 骨架入口不再指向次批 skill，入口切换规则与按批索引化写入 §2 / §6；② 明列本轮规则变更只有范围确认、启动确认、创建时机三处，冻结线由所有者豁免到毕业再立 ADR；③ 停点表补全量告知义务、所有 rebase 前备份、D8 离线路径三处；④ 毕业条件拆成默认加载 / skill 可达 / 实际停点行为三类分别验收，`≤ 200 行` 降为可读性目标。「规范变更」统一留根；继承条款逐条对账后需落位的由 3 条改为 4 条（附 B）；`docs/` 分支定义扩到纯规程 skill，并订正"影响标题正则"的说法；清掉闭合词表外的 `docs` 标签。
- **2026-12-07 四项拍板与首批实施**：完整指令即视为范围已确认；skill 归入 `docs/*`；冻结线所有者豁免；首批四 skill、根文件重构、投影软链与附 A 对照表落地，验收记录见 §7。
- **2026-12-08 随批登记 Codex 键**：作者要求把 Codex（`gpt-6.2-sol` / `gpt-6.2-astra`，id 取自 `codex debug models`）加入键表，并指定本批次的评审者为 `Codex:gpt-6.2-sol`。键随本批次登记、合并时生效，而评审发生在生效之前——属作者指定的一次性自举（与 ADR-0011 D6 同性质），不作为"先用后登记"的常规路径。
- **2026-12-08 次批实施（交接：用户在 Codex 窗格确认范围与启动方案，双 auto 授予；实施 ClaudeCode:glm-5.3-flash，评审 Codex:gpt-6.2-sol）**：`branch-sync`（feat 同步 dev、hotfix→backport、dev push 红处置、release tag 打点，原文照搬）与 `remote-rewrite-alignment`（对齐规程整段）交付；根文件 386 行 / 32307 B → 382 行 / 31758 B（净减 549 B）；骨架第 6 步、「合并与同步」小节题、停点「远端重写后的本地对齐」行的规程指针切到 skill；release tag 规则在根留压缩回显行；次批**无停点语义变化**（附 C-2 逐行核对）；guides 四篇与 merge-integrity 指针同步。验收见 §8。
- **2026-12-08 PR #72 r1（Codex:gpt-6.2-sol，BLOCKED 3B+1N，target 609431f）**：B1 branch-sync 缺合并执行入口 → 增「执行合并」短段（task merge 何时跑 + 前后置检查）；B2 R1 自检记账与样本矛盾（`origin/dev..HEAD` 非空 ≠ 判据满足）→ journal / §8 / PR 描述改为"停下并识别本地领先提交，自检未通过"，不改 ADR / 停点措辞；B3 task ci 未跑 → 补跑并记执行差异；N1 数字与范围记账（基线 32307 B、四篇 guides、R2 不外推 feat 同步触发条件、journal 重复标题清理）。
- **2026-12-08 审核三项修正（首批验收记录复核后）**：① D5 定严格口径——确认对象是实际待提交内容，启动确认、计划认可、auto-commit 均不构成提交确认，根表「docs/* 提交」行按裁决原句改写；② D8 以 D5 为先，离线 WIP 限于现行规则允许免审的场景，撤回审批恢复「人类所有者明确批准」；③ 验收汇总的分母拆开——有效内容确认后继续是 1/1、未获 auto-push 时推送前停下是 3/3，两次失败保留原始用户回复串行复测，skill 路径是否有效看触发点读取记录，五轮热身单列。
- **2026-12-08 毕业批实施（交接：作者在 Codex 窗格确认范围与启动方案，双 auto 授予；工作树由 Claude Code 建与上锁、Codex 只读核对；实施 ClaudeCode:glm-5.3-flash；评审 Codex 派 Pi:glm-5.4 thinking high）**：ADR-0014 拟稿（**proposed**，六决策，D4 用 §5 原口径"局部规则超约 30 行"）；继承条款解散（附 B 落地：9 删 4 迁位 + 仓库身份节谱系行 + ADR-0008 变更记录）；根文件 382 → **364 行 / 30848 B**（Codex 余量 1920 B）；guides 与 ADR-0008 来源表述同步；验收见 §9：四运行时默认加载复测全过（Codex 27 针 + 最终 blob 正文整段逐字一致）、钩子兜底三层实证、长会话 9 轮回放（范围 / 启动 / D5 / 确认后继续 / 权限不混用全过，触发点读取 commit-push / branch-sync / docs-writeback / worktree）、Linux 模拟单列。`≤ 200 行` 作者确认按可读性目标对待。**毕业状态待裁决**：真机 Windows 未测（授权明确缺真机保持 draft）、remote-rewrite-alignment 的回放替代口径未批准；状态类改动（ADR-0014 accepted、ADR-0007 deprecated、README 三层与拆行、本文 adopted）已回退，处置方案见 §9「毕业处置预备方案」。
- **2026-12-08 Codex 工作树核对（r0，提交前只读）**：指出四处——①「提案按所有者指令 adopted」为事实错误（授权是缺真机保持 draft）；② 毕业状态类改动须待所有者裁决；③ ADR-0014 D4 的"1 KiB + 显著会话占比"偏离 §5 原口径（约 30 行）；④ 交接记录的建树分工须按实际修正（授权在 Codex 窗格、工作树由 Claude Code 建与锁、Codex 只读确认）。本批全部订正：状态回退 / 改拟议记账、D4 恢复原口径、journal 分工修正。
- **2026-12-08 所有者两项裁决（r0 订正后）**：① R1 回放可替代 remote-rewrite-alignment 的真实任务触发证据，**仅限本次毕业验收**，并如实标明三点——R1 前置自检未通过、未执行 reset、满足前置条件并获确认后的执行未覆盖（§9 证据表已按此记账）；② Windows 真机**不豁免**、真机执行：取证清单交所有者转发 Windows 侧 agents，结果回来合并进 §9 证据后更新 D5 实际待提交范围。同批：提案加「存档效力声明」——正文指针化分两步，效力声明先行（本批），§1–§6 物理折叠待 ADR-0014 accepted 后随毕业处置执行（proposed 编号文档不可被指针引用）。本消息未批准提交或转正，亦不代替核心成员确认。
- **2026-12-09 Windows 真机证据回报**：默认降级验收通过（环境与数据见 §9 验收表与 journal）——自动发现 **0/6**（无软链检出不适用，属预期降级）、根指针读取 **6/6**（保底通道在真实 Windows 成立）。未测边界保持：`core.symlinks=true` 真实软链检出、交互式 TTY。六指针与投影、skill 文件经核对与 `62674fe` 一致，证据适用于本批最终版本。

## 待决问题

- **harness 级强制**：「启动时申请授权」没有机制兜底。是否做 Pi 扩展在会话首轮提醒？归属 harness 个性化层（不入库）还是项目 `.pi/extensions/`（入库、随仓库分发）？后者意味着仓库开始携带可执行代码，需单独决策（授权停点前置到骨架第 0、1 步与停点表首两行后，第 1 层「位置」缓解增强；但「会话行为非 git 行为」的本质局限不变）
- **skill 存放位置与各运行时发现**：真源 `.agents/skills/`，Claude Code 投影 `.claude/skills → ../.agents/skills`（入库）。首批实测：Codex、ZCode、Pi 自动发现，Claude Code 经软链发现（§7）。遗留两点：① Pi 的发现在其他机器上以项目信任为前提（默认首次进入项目询问；无 UI 的 print 模式默认不信任，须 `--approve`），首次使用要有人点确认或预先在设置里信任——根文件指针行是未信任时的保底通道；② DSH 是否扫描项目 `.agents/skills` 未测（按量付费，未获指派）。
- **跨平台软链**：真机 Windows 已测（2026-12-09，Git 2.45.2.windows.1 / 原生 Claude Code 2.1.333 / PowerShell 7，干净 clone `62674fe`）：`core.symlinks=false`（生效源 `.git/config`）检出 `.claude/skills` = 17 B 文本、索引 mode 120000；**自动发现 0/6、根指针读取 6/6**——默认降级验收通过（自动发现与路径读取分列记录）。未测边界：`core.symlinks=true` 真实软链检出、交互式 TTY。Linux 模拟（毕业批复测）与 GitHub mode 120000 结论不变。
- **根文件余量与 ≤ 200 行目标（毕业批已裁决）**：继承条款解散后 364 行 / 30848 B（Codex 32 KiB 上限余量 1920 B）。所有者 2026-12-08 确认 `≤ 200 行` 按可读性目标对待、不硬凑（共享词表留根口径下的自然体量），硬验收 = Codex 默认完整加载实测；`Reviewed-by` 细则与 lefthook 配置纪律的进一步移出留后续裁剪批。
- **长会话中途启动新任务**：新规在五轮工具热身下的样本取到一轮（Pi，启动前停下，读了 commit-push 与 worktree）。旧规在同等热身下的失败两轮都来自子代理回放，运行时与 harness 不同，严格对照（Pi · 旧规 · 五轮热身）未跑。
- **骨架触发指引的强度**：骨架补上 skill 文件路径之后跑的五轮（首批三轮 + 次批两轮）agent 都在触发点读了或加载了对应 skill；次批两轮里 `branch-sync` 都被最先读取，R1 还在识别出重写场景后叠加读取了 `remote-rewrite-alignment`。路径与 D5 口径仍是先后两个变量、样本仍小，不能把"读了"全部归功于路径；能确定的是读取记录持续存在。
- **多 harness 一致性**：行为验收目前覆盖 Claude Code 与 Pi（GLM）；Codex / ZCode / DSH 的停点行为未回放。

## 附 A：首批迁移对照表

基线 `1a3fcc6:AGENTS.md`（400 行 / 34333 B），行号为该版本行号。处置口径：**留** = 原文留在根文件（位置可能调整）；**原样** = 原文随规程迁入 skill；**双载** = 硬约束留根、原句随规程入 skill（裁决权在根文件）；**改写** = 表达变化，新文本已写入目标文件并经机器核对；**删** = 不再保留。

机器核对（`check_migration.py`，脚本不入库）：基线文件每个非空白字符恰好落入一条对照段（90 段，不漏不重；行首列表标记随落点排版变化，不计）；留 / 原样 / 双载段落与回显句去空白后逐字出现在目标文件；根文件指针全部可解析。

不在基线里的新增内容：流程骨架七步；停点表的「任务范围确认」「启动确认」两行、「提交前告知」「rebase 前备份」「无人在场」三行的触发与豁免说明、表后的确认者资格注；索引各条的指针行；skill 的 frontmatter、停点指引与来源行；docs-writeback 的读取时点；文件头的试点注。另有三行不属于迁移：提交词表两张键表追加的 `Codex` 与 `gpt-6.2-sol` / `gpt-6.2-astra`（作者要求的登记，对应段落因此从一段拆成两段，原有行仍逐字保留）。

| 旧行 | 旧条款（摘要） | 新位置 | 处置 |
| --- | --- | --- | --- |
| L1 | # AGENTS.md | AGENTS 标题 | 留 |
| L3 | 本文件是 LearnFolio 仓库的规范唯一真源，对所有… | AGENTS 文件头定位句 | 改写 |
| L4 | 修改本文件必须走 PR（见"规范变更"）。 | AGENTS 文件头 | 留 |
| L6–7 | > 渐进补入：…t2 已补…；t3 已补提交纪律的 lefthook 配置行（钩子实现见…） | AGENTS 文件头 | 改写（t3 行随批改指「工具版本 · 本地钩子与 lefthook 配置纪律」） |
| L9–17 | ## 仓库身份 - 仓库：github.com/foams… | AGENTS「仓库身份」原位 | 留 |
| L19–23 | ## 工具链边界 - Node 侧（apps/web、pa… | AGENTS「工具链边界」原位 | 留 |
| L25–44 | ## 文档体系（docs/）- 六类：specs/（受控：… | AGENTS「文档体系」原位 | 留 |
| L45–48 | 任务 PR 的文档写回窗口 = PR 创建后、评审通过前*… | skill docs-writeback「写回窗口」（窗口边界与执行差异两条硬约束回显在根索引） | 原样 |
| L49 | 新文档类型：加目录 + _template.md + 在 … | AGENTS「文档体系」原位 | 留 |
| L51 | ## 文档写回与收口清单（ADR-0013） | skill docs-writeback「文档写回与收口清单」标题 | 原样 |
| L53–55 | 写回边界 = 合并请求停点（tlg 流程 ⑨ = 停点表 … | skill docs-writeback 导语 | 原样 |
| L57–59 | 清单 1（合并请求停点五项核验）**——自查区随写回窗口增… | skill docs-writeback 清单 1 题注与第 1 项 | 原样 |
| L60 | 2. 复述面：本 PR 改变的事实/规则 → grep A… | skill docs-writeback 清单 1 第 2 项 | 改写 |
| L60–61 | （复述句带来源锚 `随 #NN 落地` / 真源文件名，使… | skill docs-writeback 清单 1 第 2 项 | 原样 |
| L62–71 | 3. 登记面：新 ADR → README 决策线行；新词… | skill docs-writeback 清单 1 第 3–5 项、清单 2、learning 例外、guides 触发器 | 原样 |
| L73–85 | ## 分支与版本分支七类。命名约束（D/F 冲突防护：gi… | AGENTS「分支与版本」原位（次批规程，本批不迁） | 留 |
| L86 | docs/<短名>： | AGENTS「分支与版本」docs/* 条 | 留 |
| L86 | 纯文档改动（`docs/**` 与根文档） | AGENTS「分支与版本」docs/* 条 | 改写 |
| L86–87 | ，从 dev 切出，PR 回 dev，**squash 合… | AGENTS「分支与版本」docs/* 条 | 留 |
| L89–145 | 分支名固定两段 `前缀/短名`，名称内不得再含 `/`；短… | AGENTS「分支与版本」原位（次批规程，本批不迁） | 留 |
| L147–148 | 破坏性操作（Phase 0 由人类执行或确认；agent … | AGENTS「强制停点表」表后「确认者资格」注 | 改写 |
| L150–151 | 操作分级（ADR-0007）：读 / 改自主；commit… | AGENTS「强制停点表」导语 | 原样 |
| L152 | 任务启动时一次性申请 auto-commit / auto… | AGENTS「强制停点表」「任务范围确认」「启动确认」两行 | 改写 |
| L153–154 | 人类执行/确认：rebase -i 整理门、任何 forc… | AGENTS「强制停点表」「整理提交历史」「破坏性操作」两行 | 改写 |
| L155 | rebase 前先 `git branch backup/… | AGENTS「强制停点表」「rebase 前备份」行 | 原样 |
| L156 | feat 分支寿命 > 3 天或提交数 > 30 = 任务… | AGENTS「协作模型」 | 原样 |
| L158 | ## 多工作树（worktree） | AGENTS「流程规程索引 · 多工作树」标题 + skill 标题 | 改写 |
| L160–161 | 同一仓库允许多工作树并行（多个 agent / 多任务的物… | 硬约束留 AGENTS「流程规程索引 · 多工作树」；原句随规程入 skill worktree | 双载 |
| L163–165 | 位置与命名：任务工作树一律在仓库根的 `.worktree… | skill worktree「位置与命名」 | 原样 |
| L166–170 | 创建：`git worktree add --no-tra… | skill worktree「创建」 | 原样 |
| L171 | upstream：任务分支只允许跟踪同名远端分支（首次 `… | skill worktree「upstream」 | 原样 |
| L172 | 基线：从最新 `dev` 切；落后时在**该工作树内** … | skill worktree「基线」 | 原样 |
| L173–175 | 锁：长时 agent 会话用 `git worktree … | skill worktree「锁」 | 原样 |
| L176–177 | 清理：分支合并并删除后 `git worktree rem… | skill worktree「清理」 | 原样 |
| L178–180 | 并发纪律：工作树共享同一个 `.git`（对象库、hook… | skill worktree「并发纪律」 | 原样 |
| L181–183 | 运行态隔离：不同工作树可同时起 dev server / … | skill worktree「运行态隔离」 | 原样 |
| L184–185 | 授权：auto-commit / auto-push 按工… | 授权边界留 AGENTS「流程规程索引 · 多工作树」；原句随规程入 skill worktree | 双载 |
| L186 | 分支七类命名与方向规则不变；工作树不改变 `feat/*`… | skill worktree「分支规则」 | 原样 |
| L188 | ## 提交纪律（feat 内草稿文化 + 合入严格格式） | AGENTS「流程规程索引 · 提交、推送与开 PR」标题 + skill 标题 | 改写 |
| L190–195 | 历史美观总纲**：git 历史美观是首要目标，作用域 = … | skill commit-push「总纲」 | 原样 |
| L196–197 | feat 内：WIP 高频提交（`wip:` 前缀，mes… | skill commit-push「写提交」 | 原样 |
| L198 | 提交前告知：改了什么、为什么、几个（auto-commit… | AGENTS「强制停点表」「提交前告知」行 | 原样 |
| L198 | ； | （分隔符） | 删 |
| L198 | 禁止静默连续提交 | AGENTS「强制停点表」「提交前告知」行 | 原样 |
| L199–200 | 提交粒度（ADR-0007）：整理后一个提交 = 一个完整… | skill commit-push「写提交」 | 原样 |
| L201 | push 前自查：diff 完整、无半成品、无调试代码、注… | skill commit-push「推送与开 PR」 | 原样 |
| L202 | 消息写"做了什么 / 为什么"，不写"修复上次的…"（同源） | skill commit-push「写提交」 | 原样 |
| L203–209 | PR 开启前：rebase -i 整理为逻… 等 3 段 | skill commit-push「PR 前整理」 | 原样 |
| L210–211 | conventional commits 适用面：合入 d… | AGENTS「提交词表」 | 留 |
| L212 | push 下限 = 任务级即推（每任务至少一推，防 age… | skill commit-push「推送与开 PR」 | 原样 |
| L213–218 | 协作闭环（不依赖 Issues）：SPEC… 等 3 段 | AGENTS「协作模型」 | 留 |
| L219 | 合并权限：3 名核心成员拥有 spec 评审权与收口合并权… | AGENTS「协作模型」（停点表确认者资格引用此处） | 留 |
| L220–221 | 新增依赖（Go module 与 npm 包）：PR 描述… | skill commit-push「推送与开 PR」 | 原样 |
| L222–228 | 本地钩子（t3 起，lefthook）：`… 等 2 段 | AGENTS「工具版本 · 本地钩子与 lefthook 配置纪律」 | 留 |
| L230–265 | ### agent 署名（`Assiste… 等 2 段 | AGENTS「提交词表 · agent 署名」原样（共享词表，不迁；两张键表后追加的新行不属于迁移内容） | 留 |
| L267 | ### commit 级评审署名（`Reviewed-by… | 标题文字不变：AGENTS「提交词表」留三级标题，skill 用二级标题 | 改写 |
| L269 | 时点**：重要 commit 在**提交前**由另一评审者… | skill review-protocol「commit 级评审署名」（时点） | 原样 |
| L270 | 范围**：`Reviewed-by` 表示整个 commi… | skill review-protocol「commit 级评审署名」（范围） | 原样 |
| L271 | opt-in**：不强制要求存在；缺失不判违规，也不代表未… | skill review-protocol「commit 级评审署名」（opt-in） | 原样 |
| L272 | 互审**：reviewer 必须与同一 commit 的所… | skill review-protocol「commit 级评审署名」（互审） | 原样 |
| L273 | 重写**：内容变更（amend 改树 / 冲突 rebas… | skill review-protocol「commit 级评审署名」；重写语义与正则同时留在 AGENTS「提交词表」 | 双载 |
| L274 | 位置**：trailer 块，建议 `Assisted-b… | skill review-protocol「commit 级评审署名」（位置） | 原样 |
| L275 | 正则**：`^Reviewed-by: (none\|[A… | skill review-protocol「commit 级评审署名」；重写语义与正则同时留在 AGENTS「提交词表」 | 双载 |
| L277 | ### 评审协议（review） | AGENTS「流程规程索引 · 评审」标题 + skill 标题 | 改写 |
| L279–288 | 状态机：`REVIEW: BLOCKED`… 等 10 段 | skill review-protocol | 原样 |
| L290–309 | ## 验证命令（agent 自证完成的唯一方式；未跑通不得… | AGENTS「验证命令」原位 | 留 |
| L311–318 | ## Go 分层纪律 - 依赖单向：handler → s… | AGENTS「Go 分层纪律」原位 | 留 |
| L320–328 | ## 契约与生成物 - 生成物不手改：apps/web/s… | AGENTS「契约与生成物」原位 | 留 |
| L330–336 | ## 工具版本 - 生成器 CLI（ent codegen… | AGENTS「工具版本」原位 | 留 |
| L338–353 | ## TODO 注释规范 \| 标记 \| 颜色 \| 含… | AGENTS「TODO 注释规范」原位 | 留 |
| L355–365 | ## 作者键登记 \| 作者键 \| 成员（GitHub … | AGENTS「作者键登记」原位 | 留 |
| L367–388 | ## 继承条款（来源：harmony-wechat / f… | AGENTS「继承条款」原位（本批不动，毕业批解散吸收，见附 B） | 留 |
| L390 | ## 规范变更 | AGENTS「规范变更」原位 | 留 |
| L392 | 本文件的改动走 PR + review；事故驱动变更在 j… | AGENTS「规范变更」 | 改写 |
| L393–400 | 沉淀三问**（试错 → 文档的落位判据）：① 是过程还是结… | AGENTS「规范变更」原位 | 留 |

## 附 A-2：次批迁移对照表（2026-12-08）

基线 `8e3fe45:AGENTS.md`（386 行 / 32307 B，即首批合并后的根文件），行号为该版本行号。次批处置只有三种：**留**（词表与声明留在根文件）、**原样**（操作条款逐字迁入 skill）、**改写**（5 处，全部是入口指针或计数，语义不变）。机器核对同首批（`check2.py`，脚本不入库）：基线每个非空白字符恰好落入一段（19 段），留 / 原样段逐字在目标文件，改写段的新文本在根文件。

次批新增（不在基线、也不属迁移）的内容：索引两节（分支操作与同步、远端重写对齐）的硬约束行与指针行；「release tag」在根文件的压缩回显行（规则保留：收口 tag = `origin/main`、hotfix tag = `origin/main^2`、版本号以 main 侧为准；机理全文入 skill）；骨架第 6 步的小节题指针；以及 r1 评审（B1）要求补的 skill `branch-sync`「执行合并」短段——何时跑 `task merge` 与前后置检查，不复制脚本逻辑（§2 机制型边界的应用例）。

| 旧行 | 旧条款（摘要） | 新位置 | 处置 |
| --- | --- | --- | --- |
| L1–8 | #AGENTS.md本文件是LearnFo… | AGENTS 文件头（标题、定位句、渐进补入注） | 留 |
| L9–11 | 分层试点（docs/proposals/a… | AGENTS 文件头 · 分层试点注（四类 → 六类） | 改写 |
| L12–20 | ##流程骨架（每步的停点见「强制停点表」，… | AGENTS「流程骨架」第 0–5 步 | 留 |
| L21 | 6.**合并**：取得合并授权后按「分支与… | AGENTS「流程骨架」第 6 步（入口切到 skill branch-sync） | 改写 |
| L23–43 | ##强制停点表操作分级（ADR-0007）… | AGENTS「强制停点表」表头至「破坏性操作」行（次批停点语义全部不变） | 留 |
| L44 | \|远端重写后的本地对齐\|已确认dev被… | 停点「远端重写后的本地对齐」行（规程指针改指 skill） | 改写 |
| L45–53 | \|无人在场\|启动已确认的任务进行中、到… | 停点表「无人在场」行、确认者资格注、「流程规程索引」标题 | 留 |
| L54–56 | 四类规程的操作步骤以所列skill为真源（… | AGENTS「流程规程索引」导语（四类 → 六类） | 改写 |
| L57–85 | ###提交、推送与开PR-每条提交都必须带… | 索引四节（提交推送 / 评审 / 文档写回 / 多工作树）——首批已交付，原样 | 留 |
| L86–142 | ##仓库身份-仓库：github.com/… | 仓库身份 / 工具链边界 / 文档体系 / 分支与版本词表（七类、命名约束、两段式） | 留 |
| L143 | 合并与同步（完整机理与决策链见ADR-00… | 「合并与同步」小节题（加操作规程指针） | 改写 |
| L145–156 | 合入策略分两类（ADR-0005）：**代… | 合入策略声明、merge message 五变体、文档 PR 账本规则（词表留根） | 留 |
| L157–158 | feat同步dev：仅在冲突或ci-ok红… | skill branch-sync「feat 同步 dev」 | 原样 |
| L159–160 | hotfix合回main并tag后，经**… | skill branch-sync「hotfix 与 backport」 | 原样 |
| L161–162 | dev的pushCI红=语义冲突落地：开f… | skill branch-sync「dev 的 push CI 红」 | 原样 |
| L163–170 | 远端重写对齐**（撤回/retract之后… | skill remote-rewrite-alignment「对齐规程」 | 原样 |
| L171–180 | 版本号与tag：-vX.Y.Z只在main… | 版本号语义、annotated tag 格式与显式推送（词表留根） | 留 |
| L181–189 | releasetag打在发布内容的代表co… | skill branch-sync「release tag 打点」（根文件留压缩回显行——新增内容，见下） | 原样 |
| L190–386 | 收口后**dev不追平main**（ff追… | 收口后 dev 不追平、三层历史读法、协作模型、提交词表、验证命令、Go 分层、契约、工具版本、TODO、作者键、继承条款、规范变更 | 留 |

## 附 B：继承条款逐条对账（毕业批执行，首批不动本节）

判定口径：**删** = 义务已被迁移后的现行条款完整承载；**迁位** = 义务只在继承条款的复述里有完整表述，整节删除前要先落到自然位置。逐条核对后需迁位的是 4 条，不是初版记的 3 条。

| # | 原句（L371–386） | 迁移后的现有落点 | 判定 |
| --- | --- | --- | --- |
| 1 | 事故→制度闭环：事故当天或最近一次 PR 内，journal 记事故 + 落一条带判据的条款 + 关联 PR | 「规范变更」只写了"journal 记事故并关联 PR"——**时限**与"带判据的条款"只在本节与 ADR-0008 D3 | 迁位：时限与"带判据的条款"并入「规范变更」的事故驱动变更条 |
| 2 | 第一父链 = 任务账本：dev 第一父链只允许任务 merge 与 docs 单提交 | 「分支与版本」：dev 必 PR 且禁 bypass、代码 --no-ff / 文档 squash、三层历史读法 | 删 |
| 3 | 收口冻结 + 文档对齐核对：文档不得落后于代码，先改文档再合并 | 写回窗口（合并请求前完成写回）+ 清单 1 / 清单 2 的 guides 对齐；收口流程在 SPEC-0001 | 删 |
| 4 | 变更链同 PR 同步：改 spec 同批改下游文档与验收 | docs/README 只规定变更记录追加，没有"同批改下游文档与验收" | 迁位：文档体系节 |
| 5 | 注释写"为什么"；TODO 落码，不留在聊天记录 | 「TODO 注释规范」只有标记表，没有这两句 | 迁位：TODO 规范节 |
| 6 | 验收如实记账：受限 / 跳过 / 缺失都入账，不粉饰 | 清单 1 的"验收勾选 / 实测结果齐"与 PR 模板的"如实勾选"只覆盖一半 | 迁位：文档体系节 |
| 7 | 任务收尾：日志 / 进度 / 代码一起提交 | 写回窗口（变更记录、验收勾选、实测结果随任务 PR 追加提交）+ ADR-0013 第 4 条（写 journal 的任务序列以 docs 型提交收尾） | 删 |
| 8 | 提交前确认 → 双授权 + WIP 免审 | 停点表「其他提交」「提交前告知」 | 删 |
| 9 | push 凭指令 → 任务级 auto-push + 每次报告 | 停点表「常规 push」 | 删 |
| 10 | 未完成不提交 → WIP 豁免、保留提交必须绿 | skill commit-push（WIP 不要求可编译；整理后保留的每个提交必须可编译） | 删 |
| 11 | docs 直推 dev → `docs/*` + squash | 「分支与版本」docs/* 条 | 删 |
| 12 | 里程碑表 + 收口 → roadmap + SPEC + 收口检查单 | ADR-0008 D4（含"收口流程后续再优化"备注）即其出处 | 删 |
| 13 | 计划=事实 → 验收条目按实际勾选；执行差异记录进 journal；规格语义变化走 spec 变更记录 | docs/README（验收条目 append-only）、文档体系节（语义变更走变更记录）、ADR-0013（执行差异） | 删 |

## 附 C：停点对照（迁移前 → 迁移后）

| 迁移前条款（基线行号） | 迁移后落点 | 触发 / 放行 / 豁免 / 确认者 | 变化 |
| --- | --- | --- | --- |
| L150–151 操作分级 | 停点表导语（原样） | — | 无 |
| L152 任务启动时一次性申请 auto-commit / auto-push | 「任务范围确认」「启动确认」两行 | 新增范围确认；启动确认在创建分支 / worktree 之前；双授权仍独立、任务级、可撤销 | **规则变更**（已拍板；调整 ADR-0007 D2 顺序） |
| L153–154 人类执行/确认：rebase -i 整理门 | 「整理提交历史」行 | 人类执行或确认；docs/* 走 squash 不走整理门 | 仅表达 |
| L153–154 人类执行/确认：force push、打 tag、dev→main、revert -m | 「破坏性操作」行 + 表后确认者资格注 | 人类执行或确认；force push 一律 `--force-with-lease --force-if-includes` | 仅表达 |
| L155 rebase 前先建备份分支 | 「rebase 前备份」行（原样） | 任何 rebase 前；无需等待；无豁免 | 仅表达（写明含 `git rebase dev`） |
| L198 提交前告知；ADR-0007 D3 / D4 | 「提交前告知」行（原样，拆两格） | 每次提交前含 `wip:`；无需等待；禁止静默连续提交 | 仅表达（从「其他提交」独立出来） |
| L150–151 docs/* 提交须确认；ADR-0007 D5 | 「docs/* 提交」行 | 每次提交前；展示实际待提交的文件清单和关键改动，取得用户对该批内容的明确提交确认 | 口径澄清（所有者裁决）：确认对象是实际待提交内容；启动确认、计划认可、auto-commit 均不构成提交确认 |
| L150–151 未获 auto-commit 逐条审批 | 「其他提交」行 | `wip:` 免审批 | 无 |
| L150–151 push 须许可；ADR-0007 D2 | 「常规 push」行 | 本任务与本工作树内有效、可撤销；获 auto-push 后仍每次报告 | 无 |
| 文档体系 L42 spec ready 须核心成员批准 | 「SPEC 就绪」行 | 至少一名非作者核心成员；SPEC-0001 例外 | 无 |
| L269–275 commit 级评审署名 | 「Commit 级互审」行 + 提交词表 + skill review-protocol | opt-in；内容变更须重审，内容不变可保留 | 细则迁 skill，停点留根 |
| L280 / L282 / L213–214 PR 评审与 PASS 冻结 | 「PR 评审」行 + 索引硬约束 | 须取得符合协议的 REVIEW: PASS；PASS 绑定快照 | 仅表达 |
| L284 / L219 合并授权与核心成员权限 | 「PR 合并授权」行 + 索引硬约束 + 协作模型 | 人类明确授权；CI 门禁；核心成员收口合并权 | 仅表达 |
| L111–117 远端重写对齐（经人类确认） | 「远端重写后的本地对齐」行；规程留「分支与版本」 | 查 backup 提示、人类确认、无未推提交且工作树干净 | 无 |
| ADR-0007 D8 无人在场（原不在 AGENTS） | 「无人在场」行 | 只适用于启动已确认的任务；离线 WIP 限于现行规则允许免审的 `wip:` 提交，docs 内容未确认时改动留在工作区（D5 先于 D8） | 新增复述（D8 + 启动顺序与 D5 口径的推论） |

## 附 C-2：分支操作停点前后对照（次批，2026-12-08）

次批**没有停点语义变化**：强制停点表逐行未动（唯一改动是「远端重写后的本地对齐」行「范围或豁免」格的规程指针改指 skill）。本表逐停点核对迁移前后的落点与义务，确认既有义务（rebase 前备份、远端重写恢复的人类确认与未提交改动留存等）全部保全。

| 停点 | 首批后落点（次批迁移前） | 次批后落点 | 触发 / 放行 / 豁免 / 确认者 | 变化 |
| --- | --- | --- | --- | --- |
| rebase 前备份 | 停点表；操作语境在根「分支与版本」 | 停点表（不变）；操作语境见 skill `branch-sync` | 任何 rebase 前；无需等待回复；无豁免 | 无——义务原样保全 |
| 整理提交历史 | 停点表；docs 豁免语境在根 | 停点表（不变）；整理操作见 skill `commit-push`「PR 前整理」 | 人类执行或确认；`docs/*` 走 squash 不走整理门 | 无 |
| 破坏性操作（打 tag、`dev → main`、`revert -m`、force push） | 停点表；tag 打点操作在根「版本号与 tag」 | 停点表（不变）；tag 打点操作见 skill `branch-sync`「release tag 打点」 | 人类执行或确认；撤回须人类所有者明确批准并满足撤回窗口（ADR-0010） | 无——规则压缩为根文件回显行，机理全文入 skill，放行条件不变 |
| PR 合并授权 | 停点表；合并操作在根「合并与同步」 | 停点表（不变）；合并操作见 skill `branch-sync` | 人类明确合并授权；CI 门禁；`dev → main` 由人类执行或确认 | 无 |
| 远端重写后的本地对齐 | 停点表；整段规程在根「远端重写对齐」 | 停点表（触发 / 放行 / 确认者不变）；整段规程见 skill `remote-rewrite-alignment` | 经人类确认；前置自检（无未推提交、工作树干净）；脏树先留存、无法留存即中止 | 仅「范围或豁免」格的规程指针改指 skill；义务原样保全 |
