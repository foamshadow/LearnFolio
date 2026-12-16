---
title: "AGENTS.md 信息分层：What/Why/How 分流与加载机制"
author: foamshadow
date: 2026-11-22
status: adopted
tags: [se-arch]
related: [ADR-0003, ADR-0005, ADR-0007, ADR-0008, ADR-0011, ADR-0013, ADR-0014, docs/proposals/task-lifecycle-gates.md, docs/proposals/agent-confirmation-chain.md, docs/proposals/herdr-collaboration.md]
adopted-as: "ADR-0014《AGENTS 信息分层：常驻规则、共享词表与按需加载规程》（2026-12-16 accepted）+ 配套落地：ADR-0007 → deprecated（部分条款）、docs/README 决策线与真源层级、AGENTS 毕业注与指针切换、guides / skill 指针同步（过程见 journal 2026-12-16-codeever-agents-layering-adoption.md）"
---

# AGENTS.md 信息分层：What/Why/How 分流与加载机制（proposal）

> **已毕业为 ADR-0014**（《AGENTS 信息分层：常驻规则、共享词表与按需加载规程》，2026-12-16 accepted）——
> 决策真源以 ADR-0014 为准。本文正文已按 docs/README.md「proposals 与毕业制」指针化，防双真源：
> 迁移对照（附 A / A-2 / B / C / C-2）、三批验收记录（原 §7–§9）与「待决问题」的原文归档于
> journal `2026-12-08-foamshadow-agents-layering-graduation.md` 附录（2026-12-16 迁入）；
> 毕业落地过程见 journal `2026-12-16-codeever-agents-layering-adoption.md`。
> 本文保留 frontmatter 与演进记录。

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
- **2026-12-16 毕业落地（codeever 审定 / ClaudeCode:glm-5.3-flash 执行）**：所有者裁决毕业并同批作出核心成员确认（skill 六件清单与 §6 分域裁决表）；ADR-0014 `proposed → accepted`（同批按毕业条件四补齐两处缺口——背景补真源分布盘点、D1 补共享词表第二轨判据、D3 补分域裁决表其余三域，内容均为本文背景 / §6 原文要点搬运）；ADR-0007 `accepted → deprecated`（部分条款，取代链挂 ADR-0014）；ADR-0008 变更记录追加裁决落定条；README 决策线拆分 0007 / 0008 并将本提案行切编号与 accepted、真源层级按分域裁决改写；AGENTS 试点注切毕业注、停点 D5 括注切指 ADR-0014 D5、谱系行附 B 指针改 journal 归档；guides 三篇七处指针修正 / 决策出处补注（review.md 与 worktree.md 的来源句无悬空引用、不动）、docs-writeback skill 来源行切指 ADR-0014 D3；本文 `draft → adopted` + adopted-as + 正文指针化，附 A / A-2 / B / C / C-2 与 §7–§9 及「待决问题」迁 journal 毕业篇附录。
