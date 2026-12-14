---
name: review-protocol
description: 'Use when 准备发起或回应 PR 评审（REVIEW: BLOCKED / REVIEW-FIX / REVIEW: PASS）、写带 target 与 body-sha256 快照行的评审评论、被评审后修正并重新送审、准备请求合并授权前核对 PASS 是否仍然有效，或在 herdr 里编排评审者（reviewing or being reviewed）。'
---

# review-protocol：评审协议操作规程

> 停点在根 `AGENTS.md`「强制停点表」（PR 评审、PR 合并授权、Commit 级互审），trailer 格式与键表在「提交词表」；
> 本 skill 只承载评审协议本身，冲突时停点与词表以根文件为准。

## 评审协议（review）

- 状态机：`REVIEW: BLOCKED`（评审者）→ `REVIEW-FIX`（作者）→ `REVIEW: PASS`（评审者）；一条评论承载一个状态，不在评论区聊天；ID 用 `B` / `N` / `Q`，阻塞项必须带证据；两轮上限，第二轮仍 BLOCKED 则拆 PR、缩范围或升级给人决策。

- `REVIEW: PASS` 是评审结论，不是 GitHub approval；同账号自审路径 = `COMMENTED` 评审 + `REVIEW: PASS` 评论 + 人类明确合并授权；`required_approving_review_count=0`（单人多 agent 阶段）。

- PASS 必须带 `target <sha>`、`body-sha256: <sha256(title + "\n" + body)>`——快照行须**顶格**（各为独立行、行首无列表标记；merge.sh 按 `startswith` 逐行提取，带 `- ` 前缀即不可解析）；所有状态评论都带角色行：`REVIEW: BLOCKED` / `REVIEW: PASS` 末行 `Reviewer: <harness>:<model>`，`REVIEW-FIX` 末行 `Author: <harness>:<model>`（键表同 `Assisted-by`，人类写 `none`）。这是协议软要求：CI 不校验评论，缺失不阻断合并，但留下状态无主的缺口。

- PASS 后 PR 标题/描述冻结：任何编辑作废 PASS，必须重新 PASS 并重新快照；PR 描述只放最终变更，末行 `Assisted-by` trailer 之后不得有内容。

- docs：squash，合并用 PASS 快照生成正文；code：`--no-ff`，merge commit 正文为空，分支提交 trailer 由 attribution 校验。

- 人类授权后 agent 可执行合并（跑脚本）；未授权不得 merge。评审状态只在评论，PR 描述不写评审过程。

- PR 级评审只在评论层；commit 级提交前互审走 `Reviewed-by`（见「commit 级评审署名」）；两者记录不同事件，不互相替代。不把评审状态写进 PR 描述（`pr-meta` 拒绝 `REVIEW` / `Reviewer` / `Author` / `Reviewed-by` 行）。键表闭合——未登记 runtime 先走登记 PR；`glm-5.3` 与 `glm-5.3-flash` 是两个键，`glm-5.4` 与 `glm-5.3` 同理。

- 历史 PASS 缺口（#27 / #28 / #29 缺席或署名与事实不符）与历史 commit 级评审均不回填；journal 记录，规则向前生效（ADR-0011）。

- docs 单意图、提交数不限（ADR-0010）。

- 选择外部 agent 评审后，再检测 `test "${HERDR_ENV:-}" = 1`。检测失败时告知作者并回到人工评审。
- 现行 Herdr 派发只从空闲且名称完整匹配 `^rv[0-9]*$` 的旧席位中选人，例如 `rv`
  或 `rv2`。指派时在席位名追加任务号。commit 级结果走会话，PR 级先发正式评审评论
  再走会话提醒。任务结束后清理上下文，将名称恢复为原席位名。
- 演练新版派发时，按 [herdr 协作提案](../../../docs/proposals/herdr-collaboration.md)
  发现和认领固定名称席位。现行派发排除 `rv-<harness>-<序号>` 席位，演练排除旧席位。

## commit 级评审署名（`Reviewed-by`，opt-in）

- **时点**：重要 commit 在**提交前**由另一评审者（agent 或人类）审完整个待提交内容，commit 生成时在 trailer 块写 `Reviewed-by: <harness>:<model>`；提交后才发生的审查不回头改旧 commit，交给下一个 commit 或 PR。

- **范围**：`Reviewed-by` 表示整个 commit 的待提交内容都被该 reviewer 审过；只审部分文件不写，未覆盖部分留到下一个 commit / PR。

- **opt-in**：不强制要求存在；缺失不判违规，也不代表未评审。CI 只校验格式（若出现），不校验存在性。

- **互审**：reviewer 必须与同一 commit 的所有 `Assisted-by` 参与者不同（互审不是自审）；人类评审的 `none` 是角色标记，不参与身份比较；多个 reviewer 不重复。

- **重写**：内容变更（amend 改树 / 冲突 rebase / fixup）使 `Reviewed-by` 失效，须重审；tree 不变（message-only / 无冲突 rebase）可保留。

- **位置**：trailer 块，建议 `Assisted-by` 在前、`Reviewed-by` 在后；一个 reviewer 一行，行序 = 评审顺序，不表达权重；merge commit 不写。

- **正则**：`^Reviewed-by: (none|[A-Za-z][A-Za-z0-9]*:[a-z0-9][a-z0-9.-]*)$`；人类评审写 `none`，多人时具体人名以 PR 评论 / journal 为准。

来源：AGENTS.md「评审协议（review）」子节与「commit 级评审署名」子节，2026-12-07 随 docs/proposals/agents-info-layering 首批迁入，原文照搬；
决策出处 ADR-0011、ADR-0013；herdr 编排见 docs/proposals/herdr-collaboration.md（draft）。
