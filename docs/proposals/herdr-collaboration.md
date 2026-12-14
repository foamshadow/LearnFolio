---
title: "herdr 多 agent 协作：评审编排约定"
author: foamshadow
date: 2026-11-22
status: draft
tags: [se-arch, tool-herdr]
related: [docs/proposals/task-lifecycle-gates.md, docs/proposals/agent-confirmation-chain.md]
adopted-as: ""
---

# herdr 多 agent 协作：评审编排约定（proposal）

<!-- docs/proposals/：想法的第一落点，不占编号（毕业时才分配 SPEC-N/ADR-N）。
     未毕业随便改（git 历史即过程记录）；毕业后守正式层纪律。
     状态词表：idea | draft | review | adopted | rejected（跃迁条件见 docs/README.md） -->

## 背景

本机 herdr 已实际承载 LearnFolio 的多 runtime agent（2026-11-22 实测：LearnFolio
workspace 5 个 tab——3 个 idle pi + 2 个 working claude），评审环节是它的最主要场景，
但编排层无约定，已有实践各自为战：

- **评审者无标记**：tab label（pi / pi2 / pi3）只是人的记号，agent 无名字，作者无法
  程序化寻址评审者。曾实践 rename（`dsh` / `cc-pilot`，2026-11-20）但随 pane 关闭消失，
  约定未固化。
- **互传无协议**：评审请求载荷、结论回传通道、等待策略各次实践不一致（PR 评论与会话
  直达混用，何时用哪个无判据）。
- **生命周期无管理**：评审者会话跨任务累积上下文，无释放与轮换机制。

挂点已存在：task-lifecycle-gates（proposals/task-lifecycle-gates.md）任务启动三项配置
已含 **review 单配置（无 / 人工 / 外部 agent）**——review=外部 agent 选中后缺执行层：
怎么找评审者、怎么互传、怎么收尾。本 proposal 补这一层。

设计原则：协议层自持（选择规则 / 互传格式 / 生命周期），**通道细节引用 herdr skill
不重复**；herdr 运行态标记（agent 名字 / tab label）接受机器本地易失，持久账本不另建
——PR 评审评论（`Reviewer:` 角色行 + target sha + body-sha256）与 commit trailer
（`Reviewed-by`）已是真源，两层不打架。

## 提议

### 1. 触发与检测时机

- HERDR_ENV 检测**不是任务启动的无条件动作**：先过 tlg 的 review 选项环节
  （无 / 人工 / 外部 agent），**仅 review=外部 agent 选中后**执行
  `test "${HERDR_ENV:-}" = 1`，再查评审者。不静默检测。
- 检测失败（不在 herdr 中）：报告人类——退回人工评审，或建议移入 herdr 再跑；
  不静默降级、不代选人工。

### 2. 席位命名与认领

- 席位使用固定名称 `rv-<harness>-<序号>`，如 `rv-pi-01`、`rv-claude-01`、`rv-codex-01`。
  作者根据席位名查找当前 pane，并核对运行时身份。任务标签可显示为 `review:<任务号>`。
  模型和思考强度由席位配置提供。
- 同一 Herdr 会话内的并发派发共用一处本地认领目录。派发端对目标席位用原子创建目录认领，
  成功后重查 pane、运行时身份和可接单状态，再发送请求。一个席位同时只服务一个请求。
  手工并行演练使用各自独占的席位。
- 收到完成回执并确认会话可接单，或确认原 pane 已退出后，才释放认领。投递结果不明或 ACK
  超时时先核对原席位。决定重派时分配新请求 ID，旧请求的晚到结果不计入本轮。

### 3. 评审者选择

- 按成员实际可用的 harness 和模型、对改动的评审能力、额外成本选择候选人。并列候选优先
  不同 AI 系列、不同模型、不同 harness、不同思考强度。异源程度是偏好，系列未知时保留未知。
  现行 commit 互审仍遵守 ADR-0011 对 `Assisted-by` 参与者的约束。
- 按量计费候选由使用者选择。没有合适席位时，可按可用配置新建会话，或请人决定如何评审。

### 4. 互传协议

正常路径只有三条会话消息。通道细节以本机 `herdr --skill` 与 CLI 帮助为准。

1. 作者派发，附请求 ID、任务和对象、快照、自己的 Herdr 回传地址。commit 级附工作树路径、
   父提交 `HEAD` 和 `git write-tree` 得到的暂存树 ID。PR 级附仓库、PR 编号、head
   和标题及描述的摘要值，明确要求评审评论的快照行顶格。
2. Reviewer 核对对象后回一次 ACK，带请求 ID 和快照，并在同一轮继续审查。异常时才追加沟通。
3. Reviewer 完成后回一次消息，带请求 ID 和结论。commit 级附发现，作者在记录
   `Reviewed-by` 前核对快照，并确认提交钩子运行后的实际父提交和 tree 一致。PR 级先按
   评审协议发正式评论，再回结论和评论链接。

Reviewer 自取评审材料。commit 级比较固定的父提交和暂存树，PR 级核对评审对象与请求快照一致。
认领状态和 ACK 服务于派发，正式评审记录沿用 `Reviewed-by` 和 PR 评论。Herdr 的工作状态用于
诊断，接单和完成分别以该请求的 ACK 与完成消息为准。超长内容可通过同机临时文件传递。

### 5. 会话生命周期

- 同一任务的复审可沿用上下文。跨任务回收时，根据 harness 能力清理上下文，或启用新会话。
  席位回池后恢复空闲标签。
- 无可用席位时，根据候选配置新建 pane 和评审会话。未被 Herdr 识别的 runtime 可用 pane
  通道手工派发，回执和快照规则相同。

### 6. 规程落位

现有入口见项目 skill `review-protocol`。毕业时更新入口及操作步骤，并用正式文档指针替换本草案正文。

## 毕业条件

- 各完成至少一次 commit 级直达评审、PR 级评论与通知、无空闲席位时新建会话，记录实际消息和结果。
- 验证同会话并发认领、快照变化、投递不明后重派及旧结果到达等异常路径。
- journal 记录实测与缺口，经毕业评审后更新正式规程。确认链的权限演进按其提案处理。

## 演进记录

- 2026-11-22 起草（idea → draft 同日于对话成形）：初版即含五项定稿——检测时机
  后置至 review 选项之后、席位命名即登记、互传分级（commit 直达 / PR 评论+提醒）、
  池化生命周期（收尾 compact 回池 + 复用为默认）、偏好表（Pi:glm-5.3 全层级默认、
  DSH 手动指定 opt-in）。
- 2026-11-22 round 1 评审吸收（PR #65，Pi:glm-5.3 经本编排首演，0B+4N+1Q，
  处置①修后 round 2 重审）：N1 related 补 `docs/` 前缀；N3 兜底落 §3/§5（偏好表
  补"作者为 Pi"行、新建 kind 按偏好表适用行、无合规候选升级人类指定）；N2/N4/Q1
  落本任务 journal（版本列、复述面判定、审查记录口径）。
- 2026-11-22 偏好表默认评审者 `Pi:glm-5.3` → `Pi:glm-5.4`（人类决定：5.4 更强且价格
  减半；键已登记于 PR #68）。演进记录中的历史轮次保留当时实际模型，不回改。
- 2026-11-22 载荷补快照顶格传递（PR #66——#65 合并阶段执行差异吸收；评审 N1
  指出 §4 规则级陈述变更应记演进行，自查区"不适用"判定随之修正）。
- 2026-12-07 §6 的 AGENTS 提醒行（herdr 编排条）随 agents-info-layering 首批迁入项目 skill
  `review-protocol`（原文照搬）；评审与合并的停点仍在根 `AGENTS.md`「强制停点表」。
- 2026-12-14 更新拟定方案：固定席位名带 harness，增加原子认领与请求 ID，绑定评审快照，
  正常会话收敛为派发、同轮 ACK、完成通知。异源程度改为选择偏好，保留评审能力和成本取舍。
