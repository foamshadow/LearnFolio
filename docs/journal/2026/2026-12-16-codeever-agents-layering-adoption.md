---
title: "信息分层提案毕业落地：ADR-0014 accepted、ADR-0007 deprecated、提案 adopted"
date: 2026-12-16
author: codeever
tags: [se-arch]
related: [docs/proposals/agents-info-layering.md, ADR-0014, ADR-0007, ADR-0008, docs/journal/2026/2026-12-08-foamshadow-agents-layering-graduation.md]
---

# 信息分层提案毕业落地

## 事件与裁决口径

所有者指令毕业（同日，`docs/proposal-graduation-status` 协作分支的 herdr / learn 毕业核对之后），
三项口径本次会话内确认：① 任务级 auto-commit / auto-push 双授权；② 指令同时构成毕业条件四
所需的「skill 首批清单与分域裁决表经核心成员确认」与所有者转正裁决；③ ADR-0014 相对毕业条件四
的两处缺口同批补齐后再 accepted。

## 缺口补齐（毕业条件四对账）

| 毕业条件四要求 | ADR-0014 拟稿状态 | 本批处置 |
| --- | --- | --- |
| 记录真源分布盘点 | 背景节无 | 补入：六层盘点 + 「AGENTS 事实上已是声明+索引层」推论（提案背景 2026-11-23 节原文要点搬运） |
| 分域裁决表与共享词表判定标准 | D3 只两大域 + 机制脚本触发 | 补入：机器行为 → `scripts/` + CI、理由与历史 → ADR、文档体系协议 → docs/README 三域；D1 补共享词表第二轨判据（引用次数决定集中维护、漏读后果决定放根） |

补齐内容均为提案自身原文要点搬运，不新增决策；补齐发生在 accepted 之前的同一 PR 内
（编号与文件名随 accepted 冻结）。

## 落地清单

- 提案 `agents-info-layering`：`draft → adopted`，adopted-as = ADR-0014；正文指针化
  （frontmatter + 演进记录保留，演进记录新增 2026-12-16 条）；附 A / A-2 / B / C / C-2、
  §7–§9 与「待决问题」原文迁入 journal 毕业篇（`2026-12-08-foamshadow-agents-layering-graduation.md`）附录
- ADR-0014：`proposed → accepted`；背景补真源分布盘点、D1 补第二轨判据、D3 补三域；
  补记说明的验收记录指针改指 journal 归档位置
- ADR-0007：`accepted → deprecated`（部分条款：D2 启动顺序取代、D5 / D8 口径澄清、
  Phase 0 起口径注——由 ADR-0014 D5 承载；按部分取代约定不挂 superseded-by，
  反查用 `git grep "supersedes.*ADR-0007"`）；变更记录追加
- ADR-0008：变更记录追加（2026-12-08 解散条的「毕业状态待裁决」落定；附 B 指针改 journal 归档）
- docs/README.md：决策线拆分 0007 / 0008 两行（0007 状态改 deprecated 部分条款）、
  0014 行切编号与 accepted；真源层级按 ADR-0014 D1 / D3 改写
  （AGENTS = 停点 / 词表裁决层、skill = 程序真源、ADR = 决策、guides = 教学；机器行为以 scripts + CI 为准）
- AGENTS.md 三处：文件头试点注切毕业注；停点「docs/* 提交」D5 括注切指 ADR-0014 D5；
  仓库身份谱系行的附 B 指针改 journal 归档
- guides 三篇七处：agent-collaboration（试点出处、启动两停点出处、docs 确认口径、附 B 指针）、
  doc-system（试点条补毕业与 D3 指针）、git-workflow（规则原文出处、开工仪式出处）
  悬空指针修正 / 决策出处补注；review.md 与 worktree.md 的迁移来源句无悬空引用、不动
- `.agents/skills/docs-writeback`：来源行「该提案 §6」切指 ADR-0014 D3

## 如实记账

- 试点期流程冻结线由所有者豁免、毕业再立 ADR——本批即「毕业再立」的兑现，ADR-0014 补记说明已载明
- 验收遗留边界保持原记录：真机 Windows `core.symlinks=true` 软链检出与交互式 TTY 未测、
  DSH 发现与停点行为未测、Codex / ZCode / DSH 停点行为未回放（ADR-0014 后果节已载，
  原始记录见 journal 毕业篇附录「待决问题」）
- `≤ 200 行` 按所有者 2026-12-08 裁决为可读性目标（364 行为共享词表留根口径的自然体量），
  硬验收 = Codex 默认完整加载——两次实测分记版本：① journal 毕业篇附录 §9，实测对象 =
  毕业前版根文件（364 行 / 30,848 B）；② r1 评审复审复跑（Codex CLI 0.178.0，用本机配置、
  未单独隔离 CODEX_HOME），实测对象 = 本批当前版根文件（blob b6d81e4，365 行 / 30,843 B），
  首末行 + 16 个二级标题 + 6 条 skill 路径共 24 项全命中
- 本机环境缺 pnpm，`task ci` 全量跑不了；本批（含 r1 / r2 修正）为纯文档改动，验证 =
  轻量自检（悬空引用扫描 / 编号与状态自洽 / 词表键合法），以 PR CI 结果为准

## 经验

- 毕业处置按「预备方案 → 所有者裁决 → 同 PR 落地」走通：拟稿期把回退与预备方案写清楚，
  裁决后的执行就是机械动作
- ADR 拟稿与毕业条件逐条对账要在 accepted 前做——编号冻结后再补内容要走新的变更轮；
  本批两处缺口都是在启动确认阶段对账发现、同批补齐的
- 正文指针化后，指向已删节号的引用即悬空——迁移完成后要对全仓扫一遍 `提案 §` 留存指向，
  历史叙事（演进记录、journal 事件记录）里的节号不算悬空，活引用才算；r1 评审 B2 即此漏网

## 审查记录

| 轮次 | 对象 | 评审者 | 类型 | 结论与处置 |
| --- | --- | --- | --- | --- |
| r1 | 02b6772 | Codex:gpt-6.3-astra | PR 级评审，REVIEW: BLOCKED（2B + 1N） | B1 doc-system 设计七对同一冲突给出两种裁决（149 / 168 行一律按 AGENTS vs 151 行与 ADR-0014 D3 分域），且试点条只列首批四类 → 设计七规定句补分域收窄、误区 1 改分域裁决口径、试点条补次批两类并指 D2 完整清单；B2 ADR-0014 五处指向已指针化提案的 §5 / §6 / §7–§9 悬空 → 删节号（内容已并入本篇）、验收出处切指 journal 毕业篇附录、补记说明补毕业前版 fa5faaf 指针；N1 两次加载验收未标版本 → 如实记账分记版本。修正以 REVIEW-FIX 回执报复审 |
| r2 | 1728d65 | Codex:gpt-6.3-astra | PR 级评审，REVIEW: BLOCKED（B1 残留冲突，B2 / N1 核验解决），两轮到限升级人类裁决 | B1 设计七 149 行规定句仍为「优先级固定 AGENTS > ADR > guides、冲突以 AGENTS 为准」，括注只收窄操作步骤域，与 ADR-0014 D3 / docs/README 真源层级的分域裁决冲突（例：AGENTS 复述面 vs docs/README 编号协议两处给相反答案）→ 人类裁决（2026-12-17）：按评审建议文本替换维护触发器前的规定句（按域指向 docs/README『真源层级』与 ADR-0014 D3，保留维护触发器），并授权 r3 复审 |
