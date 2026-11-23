---
title: "AGENTS.md 信息分层：What/Why/How 分流与加载机制"
author: foamshadow
date: 2026-11-22
status: draft
tags: [se-arch, docs]
related: [ADR-0005, ADR-0007, ADR-0008, ADR-0013, docs/proposals/task-lifecycle-gates.md, docs/proposals/agent-confirmation-chain.md]
adopted-as: ""
---

# AGENTS.md 信息分层：What/Why/How 分流与加载机制（proposal）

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

**不可让渡**（留 AGENTS.md，每条消息在场）：仓库身份、工具链边界、Go 分层、契约与生成物、流程骨架。

**共享词表**（留 AGENTS.md，常驻；2026-11-23 新增类目——判据 = ≥2 个流程引用，防词表分叉，裁决权与判定标准见 §6）：验证命令表、分支词表 + 版本号规则 + tag 格式 + 三层历史读法（读法本体）、合入策略声明、trailer 正则 + 重写语义 + harness/model 键表、作者键登记、scope 白名单、TODO 规范、授权矩阵（读 / 改 / commit / push / 合并分级——启动、commit、push、评审、合并多流程触碰）、写回清单 1 的五个标题、沉淀三问（元路由）。

**阶段性**（进 skill）——清单 2026-11-23 扩充为 6（worktree 补入；branch-sync 吸收 merge-release 语义；remote-rewrite-alignment 新增）：

| skill | 触发（写进 description） | 内容来源（原样搬运） | 批次 |
| --- | --- | --- | --- |
| `commit-push` | 即将 commit / push / 开 PR | 提交纪律的粒度、整理门、approved 后冻结、授权语义 | 首批 |
| `review-protocol` | 评审或被评审 | 评审协议整节：状态机、快照、评论格式、PASS 冻结、herdr 编排 | 首批 |
| `docs-writeback` | PR 创建后至合并前 | 清单 1 细则、清单 2、停点语义、写回窗口 | 首批 |
| `worktree` | 开新 worktree / 并行任务 | 多工作树整节：创建 / 锁 / 清理 / 并发纪律 | 首批（初版流程骨架已引用、清单表漏列，补正） |
| `branch-sync` | 切分支 / rebase / 合并 / 打 tag / 回滚 / hotfix / backport | 分支操作程序面：rebase 时机、tag 打点操作、hotfix→backport、dev push CI 红处理（词表与读法本体留 AGENTS 共享词表区，不搬运） | 次批 |
| `remote-rewrite-alignment` | `pull --ff-only` 失败 / diverged / push 被非 fast-forward 拒 | 远端重写对齐整段 | 次批（是否与 branch-sync 合并，清单评审定） |

机制型流程的 skill 写作边界：机制已被脚本承载的（`merge.sh` 五变体与 tag 打点、`retract.sh`），skill 只写「何时跑哪个脚本 + 前后置检查」，不复制脚本逻辑——脚本逻辑的真源是脚本本身。

**Why**（进 ADR）：「继承条款」「规范变更」两节本质是决策记录，迁为 ADR，AGENTS.md 留一行指向。

### 3. 目标结构

```
AGENTS.md          What-常驻 + 共享词表 + 流程骨架 + 索引行   ≤ 200 行（现 400 行 / 33.5 KiB）
skill ×6           What + How（阶段规程，无教学）
AGENTS.md（嵌套）  What-区域                               推迟
docs/adr           Why                                     新增：本决策；迁入继承条款、规范变更
docs/guides        How-教学 + What-复述（人类读）           保持现状
docs/specs         What-验收                               不动
```

流程骨架里的触发指引写成**硬触发**，不是"参见 X"：

```markdown
## 流程骨架（每步细则按触发读 skill）

0. 启动：申请三项配置（见 proposals/task-lifecycle-gates）；授权矩阵在上方共享词表区常驻，无需跳读
1. 切分支 / 同步 / 打 tag → 读 skill branch-sync；多任务并行 → 读 skill worktree
2. 写代码（受下方硬约束）
3. 自证：跑「验证命令」表
4. commit / push / PR → 读 skill commit-push
5. 评审 → 读 skill review-protocol；合并 → 读 skill branch-sync
6. 写回 → 清单 1（细则读 skill docs-writeback）
```

索引行三要素（AGENTS 收敛后每条 workflow 的形态）：

```markdown
### 多工作树
并行任务必须进工作树；一条分支只能在一棵树 checkout。
程序真源：.agents/skills/worktree/SKILL.md（创建 / 锁 / 清理 / 并发纪律）
```

首句 = 硬约束（该流程的不可让渡部分），第二行 = 真源指针。指针行即 skill description 的 AGENTS 内镜像：Pi / DSH / ZCode 靠它读文件，Claude Code 经投影 symlink 由 description 自动触发——两条链指向同一真源（见「待决问题」第 2 条的拍板）。

### 4. 可靠性：约束靠机制，不靠记忆

skill 加载"靠 agent 自觉触发"是已知弱点（Pi 文档原话：*"A model might fail to load a relevant skill"*）。三层缓解：

1. **位置**：触发指引写进 AGENTS.md 流程骨架，读第一屏即撞见
2. **机制兜底**：能被钩子拦的违规靠钩子——`commit-msg` 已 fail-closed 校验 trailer，skill 忘读也不会产出违规提交
3. **显式入口**：`/skill:<name>` 可由人或编排脚本强制加载

**诚实的局限**：「启动时申请授权」没有机制可兜底——它是会话行为，不是 git 行为。只能靠位置 + 触发。真正的强制需来自 harness（例如 Pi 扩展在 `session_start` 后检查首条任务消息前是否已申请），超出本提案范围，记入 §7。

### 5. 推迟项与边界

- **嵌套 AGENTS.md**：业界主流做法（agents.md 官方建议；OpenAI 主仓 88 个），但 AGENTS.md 里 api / web 的区域规则目前不足 1 KiB，拆出收益 < 维护成本。**推迟条件**：某目录局部规则超过约 30 行。注意 Pi 语义——嵌套文件只在从该目录启动时生效，与 worktree 模型兼容（worktree 是完整 checkout）。
- **guides 不作 agent 载体**：guides 是"我要学会 X"的教学层，含基础知识，对 agent 是冗余。本提案**不**把规程放进 guides；guides 保持人类读者定位，与 skill 的重叠按既有「复述面」规则对账（清单 1 第 2 项）。
- **不与 task-lifecycle-gates 重叠**：该提案定义**流程里有哪些停点**（三项配置、停点表 #1–#10）；本提案只定义**规则文本如何被可靠读到**。启动协议的归属是它，本提案依赖它、不另立。
- **继承条款节解散吸收（2026-11-23 增）**：AGENTS「继承条款」节与 ADR-0008 D1–D5 是复写关系，13 条逐条判定：9 条已被既有条款吸收（存在形式 = 重复表述，删）；3 条需真正落位——「变更链同 PR 同步」「验收如实记账」→ 文档体系节，「注释写为什么、TODO 落码」→ TODO 规范节；来源判据与不取清单纯 WHY，留 ADR-0008。终态 = 整节删除，仓库身份节留一行谱系登记 + ADR-0008 尾部「变更记录」追加一行（ADR 正文不可变，变更记录是机制内路径；解散不推翻其决策，只是承载形态变化）。
- **`.agents/skills/**` 的分支归类**：`docs/` 分支现定义为「docs/** 与根文档」，不含它。三选一：扩 docs/ 定义（skill 本质是文档变更语义，推荐）/ 走 feat/ / 单独归类。影响 PR 标题正则与 check 脚本，毕业批裁定。

### 6. 真源裁决与防漂移（2026-11-23 改向）

初版线性真源顺序 AGENTS.md > skill > guides 的前提是「同一规则存在两个详略版本」（搬运过渡期）。skill 定位升格为 **workflow 真源**后，AGENTS 对阶段性内容只留索引行，前提消失，改为**分域裁决**：

| 争议域 | 裁决真源 |
| --- | --- |
| 某个 workflow 内部的步骤 / 格式 | 该 workflow 的 skill |
| 跨 workflow 共享词表 / 键表（署名格式 + 键表、作者键、scope 白名单、验证命令表、TODO 规范） | AGENTS.md |
| 机器实际执行的行为 | `scripts/` + CI——行为异议 = 改代码，不是改文档 |
| 理由与历史 | ADR |
| 文档体系协议本身 | `docs/README.md` |

**共享词表判定标准**：被 ≥2 个 workflow 引用 → AGENTS.md（防词表分叉：新增 harness 键只改一处）；单一 workflow 专用 → 随流程进 skill。

**过渡期条款**：搬运 PR 完成前（AGENTS 仍保有程序全文），暂维持 AGENTS > skill 防双写漂移；索引化在该 PR 内一步完成，不留两版并存的稳态。索引化只适用于阶段性内容——不可让渡 What 与共享词表仍常驻 AGENTS，被否方案表中「AGENTS 只留索引」否决的是 What 失去常驻性，与本模型不冲突。

配套纪律：

- skill 变更 = 规则级严肃度：PR + review
- 机制脚本变更（`merge.sh` / `attribution.sh` / `ci.yml` 等）触发对应 skill 的复述检查，同 PR 跟进——平移 guides 维护触发器模式，清单 1 第 2 项的 grep 对账范围**扩展到 skill**
- 索引行是摘要：索引行与 skill 正文冲突，以 skill 为准（分域裁决第一行）
- skill 正文**原样搬运**自 AGENTS.md 现文，不在搬运 PR 内重写——一个 PR 里既搬又改，评审无法判断语义是否漂移。精简留给后续独立 PR
- guides 的复述句继续带来源锚（现行规则）

## 毕业条件

- skill 首批（commit-push / review-protocol / docs-writeback / worktree）落地且各被至少一个真实任务触发过（journal 可查）
- AGENTS.md 降到 ≤ 200 行（≈16 KiB；共享词表常驻的代价已接受，判据见 §2 / §6），清单 1 第 2 项对账范围含 skill，无漂移
- **symlink 实测**：仓库内 `.claude/skills → ../.agents/skills` 投影被 Claude Code 扫描触发（description 命中 → 载入 SKILL.md）——「真源一份、投影一份」成立的技术前提
- skill 首批清单与 §6 分域裁决表经核心成员确认
- 继承条款节解散吸收完成（3 条落位 + 仓库身份节谱系登记 + ADR-0008 变更记录追加）
- 至少一次"agent 在触发点正确加载 skill"的实证，以及一次"skill 未加载但被钩子拦住"的实证（验证 §4 第 2 层）
- 毕业为 ADR（新编号）：记录三层分流判据、skill 清单、嵌套 AGENTS.md 推迟条件、**分域裁决表与共享词表判定标准**、真源分布盘点；同批改写 AGENTS 定位句与 README「真源层级」、追加 ADR-0008 变更记录（「继承条款」解散吸收；「规范变更」节定留 AGENTS——沉淀三问是元路由，天然属索引层）

## 被否的替代设计

| 方案 | 否决理由 |
| --- | --- |
| 阶段规程放进 `docs/guides/`，AGENTS.md 留指向 | guides 是人类教学层，含基础知识，对 agent 纯冗余；且 docs/ 下内容不自动进上下文，What 落此处 = 靠 agent 想起来 |
| 在 AGENTS.md 里用 `@path` 引用其他文件 | Pi 1.5.2 无此机制（源码核实）；Claude Code 私有扩展 |
| 把 What 全部放进 `docs/`，AGENTS.md 只留索引 | 同上——What 失去常驻性；不可让渡的约束必须每条消息在场 |
| 只加强措辞（加粗、感叹号、"必须"） | 本次事故中 agent 并非没读懂，是没在该想起时想起。措辞强度不解决注意力调度 |
| 按小节整体搬进 skill | 「提交纪律」是 What/Why/How 纠缠体；整体搬会把 Why 一起带进 skill，与 ADR 形成双真源 |
| 现在就做嵌套 AGENTS.md | 区域规则不足 1 KiB，收益 < 成本；记推迟条件 |

## 演进记录

- **2026-11-22 draft**：首版。起于 PR #68 的授权流程事故；量化 AGENTS.md 职责混装（33.5 KiB，两节占 51.7%，guides 已有展开版但零指向）；初版量化表误用字符数标作 KB，评审 B1 指正后按字节口径重测；r2 N2（非阻塞）指「其余九节」行实为余量、行名与口径不符，合并前修正为节体净量并补口径注（四部分逐字节守恒）；核实 Pi 加载语义（只向上、无 `@file`、skill 是唯一按需机制）；定 What/Why/How 分流判据与四 skill 清单。
- **2026-11-23 重大改向（brainstorming 蒸馏；同主题不另立新 proposal，并入本件）**：① skill 从「阶段性 What+How 载体」升格为 **workflow 真源**，线性真源顺序改**分域裁决**（§6，搬运期防双写条款保留）；② 清单 4→6（§2）；③ 背景补真源分布盘点——AGENTS 事实上已是声明+索引层，拆解 = 补全程序层；④ 继承条款解散吸收方案（§5：9 删 / 3 落位 / 谱系登记 + ADR-0008 变更记录；「规范变更」定留 AGENTS）；⑤ skill 存放位置待决项拍板（`.agents/skills` 真源 + `.claude/skills` 投影 symlink）；⑥ 索引行三要素（§3）；⑦ 毕业条件补 symlink 实测、清单确认、继承解散。
- **2026-11-23 判据对齐（合并遗留矛盾消除，作者拍板 A）**：留 AGENTS 判据由「每条消息在场」单轨放宽为「不可让渡 + 共享词表（≥2 流程引用，防分叉）」双轨（§2 三类表增共享词表行）；授权矩阵、三层历史读法读法本体、TODO 规范、验证命令表等定留共享词表区；branch-sync 内容来源改为程序面（词表本体不搬运）；体量目标由 ≤ 8 KiB 改为 ≤ 200 行（≈16 KiB，§3 / 毕业条件同步）。
- **2026-11-23 保留项复核与基线更新**：初版 10 项未触及内容逐项复核，全部保留、零删除；修 2 处流程骨架 skill 名（agent-collaboration / merge 不在六 skill 清单——分别改为授权矩阵常驻指引与 branch-sync）；量化快照口径化（11-22 快照 + 11-23 复测 400 行 / 34333 B，差值 #68）；待决问题 1 补缓解状态注。

## 待决问题

- **harness 级强制**：「启动时申请授权」无机制兜底。是否做 Pi 扩展在会话首轮提醒？归属 harness 个性化层（不入库）还是项目 `.pi/extensions/`（入库、随仓库分发）？后者意味着仓库开始携带可执行代码，需单独决策（2026-11-23 注：授权矩阵随判据 A 入 AGENTS 共享词表区常驻，第 1 层「位置」缓解增强；但「会话行为非 git 行为」的本质局限不变，本问题仍开放）
- **skill 存放位置**：→ **已拍板（2026-11-23）**：真源 `.agents/skills/`（Pi 源码已核实认项目内路径），Claude Code 投影 `.claude/skills → ../.agents/skills` symlink（入库；Claude Code 已核实不扫 `.agents/skills`，投影是必要桥）。项目内 symlink 不受用户级 cc-switch resync 影响（resync 只管 `~/.claude/skills`、`~/.agents/skills` 两个用户级投影位）。遗留实测项（symlink 目录跟随扫描）入毕业条件
- **多 harness 一致性**：DSH / ZCode 是否扫描项目内 `.agents/skills` 未核实。保底通道 = AGENTS 索引行指针（三 runtime 靠读文件遵守）——指针在，投影不生效也只是退化为手动读文件，方案不塌
