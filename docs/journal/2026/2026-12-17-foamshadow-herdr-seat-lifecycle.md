---
title: "Herdr 演练后关闭席位与跨任务复用缺口"
date: 2026-12-17
author: foamshadow
tags: [se-review, tool-herdr]
related: [SPEC-0003, docs/proposals/herdr-collaboration.md]
---

# Herdr 演练后关闭席位与跨任务复用缺口

[PR #80](https://github.com/foamshadow/LearnFolio/pull/80) 的自用和共享 Pi 各自完成了多轮
评审。作者在演练后关闭了进程和 pane，未验证压缩后交给下一任务。复核确认 Herdr 返回过
作者 tab 的左右分屏布局及共享 tab 列表。用户当时没有看到这些窗口，原因未确定。
后续应在认领时报告实际位置，单独核对用户端可见性。

#77 前的提案明确要求默认压缩回池。固定 agent 名便于稳定寻址，但任务归属迁入认领记录后，
收尾步骤只写了清理或换会话。现行工具释放单轮请求后就允许重新认领。若先释放再压缩，
下一位作者可能已经开始评审。

首版仅补手工回池顺序，既有八项派发测试不覆盖跨任务压缩。随后补齐跨轮独占与回池保护。

## 工作区错位复现

新建两席时，命令目录是 LearnFolio 工作树，Herdr 调用方却在 Rust 的 `w1F:t2`，
LearnFolio 的 `w1M:t1` 只有焦点。两个席位都创建在 `w1F`。仅比较作者与评审者
的 workspace 会放过此情形。补充调用方目录校验后，实机只读检查报告错位，
未移动已有窗口。工作区名称用于诊断，同一仓库若有多个 workspace，仍以调用方为准。

随后用 Herdr 原生命令显式指定 LearnFolio 作者 pane 和工作区，创建了自用与共享席位。
工具新增 `--author-pane` 后，实机预检确认 `w1M:p1` 解析到 `w1M:t1`，默认调用仍拦截
Rust 目录。新入口的分屏、共享 tab 创建、绑定和拒绝代派发通过模拟 Herdr 测试，
没有再开重复窗口。该参数仅决定创建位置和自用绑定，不授予派发身份。

## 协作规程拆分与演练

ADR-0016 把外部运行时适配和席位操作迁入 `herdr-collaboration`。评审协议继续管理评论
和署名。根索引及评审 skill 可达新文件，Linux 上 Claude 投影指向同一份内容。未验证
其他操作系统的自动发现。脚本不解析不同运行时的状态栏，由派发者核对配置和清理结果。

在 LearnFolio 的专用派发终端中，用临时 Git 仓库的两棵工作树调用当前分支脚本。共享席位
`rv-pi-04` 位于 `w1M:t5` 的 `w1M:p6`，Pi 1.10.0，GLM-5.4 high。只审演练文件，
以下回执不作为工程提交的评审。

- 实机 Pi 没有提供 session ID。预留时的 undefined 经 JSON 往返后字段消失，误报认领变化。
  统一存 null 后重试成功，增加无会话 ID 回归测试。
- 首轮 `8776ec26` 和复审 `660a9c62` 的父提交一致，树由 `b68050d` 变为 `7eebe26`。
  两轮均 ACK、PASS 并核验，中间未释放或清理。收到回执时 Pi 仍可能在工作，须等其就绪。
- 第一轮任务收尾时 Pi 明确返回 `Nothing to compact (session too small)`。
  普通回收无法绕过保护。确认结果已保存后执行 `/new`，核实欢迎页、上下文 0.0%、
  同一终端与进程、相同模型和强度后恢复标签。以 new-session 记录本次回池。
- 第二棵工作树以同一终端和进程接收 `d9aa8441`，树为 `9d40a82`，回执与工作树均核验通过。
  此次仍然过短，原进程新会话验证后交还。两次都没有观察到真实压缩成功。独立新开 pane
  使用的是显式新建的 Pi 会话，未验证其他 harness。不同运行时的配置和压缩输出不能通用。
- 隔离测试覆盖换单失败回滚、无 session ID、清理期间的迟到消息、旧 token、操作者变化、
  进程身份与标签不符。测试不代替 Agent 对压缩输出的核实。确认令牌没有证明摘要内容的能力。

## 进度边界

2026-12-17 先行演练时规格仍为草案。2026-12-18，codeever 在提交 `b2515cc` 中批准
SPEC-0005 进入 `ready`，见[批准记录](2026-12-18-codeever-spec-0005-ready-approval.md)。
正式验收和提案毕业另行登记，旧入口继续生效。

## 正式提交前评审与回池

演练结束后，同一共享席位接收了实际工作树的请求 `eea40438`。此轮父提交 `4559486`，
暂存树 `1393d73`，提交后核对父提交、树和署名均相符。收尾时 Pi 显示
`Compacting context...`，同时 Herdr 已报告 `done` 和可交互。继续等待本轮新增的
`Compacted from 89,128 tokens`，核对原终端与进程、恢复标签后才按 compact 交还。
由此验证正常压缩路径，也解释了为什么不能仅凭 Herdr 的空闲标志释放认领。

## 审查记录

| 轮 | 版本 | 审查者 | 层级 | 结果 |
| --- | --- | --- | --- | --- |
| 1 | `d2b672b` | Pi:glm-5.4 | commit 级 | PASS。后续区分进程已退出与席位更名的恢复提示，补充 Git 检出前提。该轮评审时规格尚待非作者核心成员批准。 |
| 2 | `4423554` | Pi:glm-5.4 | commit 级 | PASS。区分退出和更名的回归测试通过。既有显式终止恢复路径依赖操作者核实，未增加身份授权。 |
| 3 | `2d7140d` | Pi:glm-5.4 | PR 级 | [原快照 PASS](https://github.com/foamshadow/LearnFolio/pull/81#issuecomment-7832135324)。后续发现分屏位置偏差，追加提交后重新评审。 |
| 4 | 暂存树 `58adc29` | Pi:glm-5.4 | commit 级 | PASS。补记 A9，增加绑定时作者移动的直接断言，明确 CLI 参数。变更后须整树复审。 |

## [PR #81](https://github.com/foamshadow/LearnFolio/pull/81) 验收补记

2026-12-18，SPEC-0005 t1 在 codeever 批准后复核。提交 `4423554` 的请求
`53d09a07` 绑定父提交 `b2515cc` 和树 `9a1728e`。核验后原 Pi 显示本轮从 43,705 tokens
压缩完成，恢复标签后交还。原共享 pane 在本轮开始时只剩 shell，重新启动 Pi 后才派发。

- A1、A6、A8 实机补验。旧调用方 pane 已不存在，默认检查停止。核对 LearnFolio 工作区后，
  新建专用派发终端，用 `new private rv-pi-05 --author-pane w1M:p9` 创建右侧分屏。
  两侧同在 `w1M:t8`。新 Pi 不加载历史，状态栏为 0.0%、GLM-5.4 high；原共享席位
  `rv-pi-04` 仍在另一 tab，未被替换。默认定位与作者移动的拒绝路径另有隔离测试。
- A2–A5 见前述实机记录。18 项测试覆盖并发认领、原子换单、清理保护、旧回执和
  进程退出等边界。退出测试使用真实子进程与模拟 Herdr，原作者绑定由隔离测试核对。
- A7 核对七个项目 skill 的根索引与 Linux 投影。旧席位入口保持不变。配置不明时
  按规程停止，脚本不验证模型状态栏或摘要。其他 harness 的适配未作实机验收。

## PR #81 评审后的布局偏差与补验

2026-12-18，成员指出实际作者仍在 `1Codex`，`PR81-review` 左侧为临时 shell，
右侧才是 Pi。前述实机记录只证明能在指定终端旁分屏，不能证明实际作者与 Reviewer 同屏。
调用环境中的 pane 已失效，创建命令允许另选作者，后续派发却重新依赖调用方。
我为继续派发创建了临时 tab，造成布局偏差。

SPEC-0005 A9 将作者选择交给派发 Agent。工具按声明定位，调用方差异只告警，
保留仓库、终端、席位归属、快照与认领检查。不得为绕过定位失败创建替代作者 tab。
隔离测试覆盖调用方失联时的自用席位绑定、派发、复审和回池，以及目标失效或被替换时取消派发。
只读实测中，显式指定 `w1M:p1` 返回 `w1M:t1`，调用方未知告警未影响结果。
Claude Code 跨 harness 验证和成员在场的实际分屏、派发待补，尚未据此勾选 A9。

## Claude Code 跨 harness 定位核对与席位创建

2026-12-18，Claude Code（本工作树会话，pane `w1M:pD`）作为派发方实测 A9，声明作者为
Codex 所在的 `w1M:p1`（1Codex tab）。两 harness 分属不同 pane，定位与创建全程实测：

- `workspace --author-pane w1M:p1` 解析到 `w1M:t1`，每条作者侧命令输出
  `Warning: caller=w1M:pD; using declared author=w1M:p1`，调用方差异仅告警不阻断。
- `new private rv-pi-06 --author-pane w1M:p1` 的分屏落在作者原 tab `w1M:t1`，不在派发方
  tab。成员在场目视确认可见——#80 时代的「用户没看到窗口」未复现，当时席位创建在
  错误 workspace，位置正确即可见。作者 cwd（主树）与命令 cwd（工作树）按 common
  git dir 判同仓库放行，「允许不同 worktree」实机成立；脚本 `workspace` 报告的目录是
  pane 前台目录，与命令目录并存属设计容忍，不依赖焦点。
- 布局核对后回收：`pane close` 关席位，store 绑定以精确 SQL 删除单行（双列 WHERE，
  前后 SELECT 留证）。发现缺口：`private_seats` 只有 INSERT/SELECT，无受支持退役路径，
  关 pane 后绑定永久残留，作者再开自用席位会被 `!store.owner(author.terminal_id)`
  卡死；库中另有 4 条历史死绑定（此前演练的临时仓库作者终端）佐证缺口早已发生。
  席位退役命令或绑定生命周期待补。

随后补齐两类席位的创建路径：

- 共享池：`new shared rv-pi-06`（复用已释放的名字）自动创建 `review-pool-01` tab
  （`w1M:tB`，1/4 席），`agent start --kind pi -- --model glm-5.4 --thinking high`
  后以状态栏实证 `glm-5.4 • high`、0.0% 空会话。共享席位不写绑定，无作者归属。
- 自用席位默认分支：`new private rv-pi-07`（无 `--author-pane`）作者取调用方，无告警，
  分屏落在派发方 tab 并绑定派发方终端。与上节显式声明分支互补，A9 创建路径两分支
  均实机覆盖。

定位准确性核对：脚本 `status` 为空（零认领；席位绑定不属认领，按设计只列请求）、
`workspace` 与 `HERDR_PANE_ID`、原生 `pane current` 三方一致，定位不依赖焦点。

边界：A9 的 `send`/`repeat`/`cleanup`/`release` 逐次声明作者 pane、目标失效不回退
（现仅隔离测试覆盖）与评审中分屏可见性，待完整派发轮补验。尚未据此勾选 A9。

## Codex 调用方失效与 Pi 自用席位核验

2026-12-18，Codex 在 `herdr-seat-lifecycle` 工作树使用 Herdr 0.9.5、Node 24.20.0
复核 A9。与上一轮 Claude Code 的默认定位结果不同，本轮环境变量仍指向
`w1F:t2` / `w1F:p2`，原生 `herdr pane current --current` 返回 `pane_not_found`，
脚本 `workspace` 随之停止。现场确认了环境值失效，未追溯具体继承来源。

同一项目有两个 Codex 会话。通过 agent 列表、终端标题和 pane 可见内容中的本轮指令及回复，
确认作者在 `w1M:tC` / `w1M:pH`。`workspace --author-pane w1M:pH` 报
`caller=unknown` 后返回正确位置。作者前台目录为主树，脚本从同仓库工作树运行。
后续作者侧命令仍须逐次声明目标，不能靠切换焦点修复调用方。

### 认领、席位与布局分别核对

- 建席前 `status` 返回 `[]`。只读核对同一实例的 SQLite，活动请求 0 条，历史请求
  8 条。此时共享席位 `rv-pi-06` 已在 `review-pool-01` 的 `w1M:pF`，Pi 空闲且可接单。
  另有 5 条自用绑定，席位和作者的 terminal ID 均未匹配到该实例任何现存 pane。
  保留原记录，未做清理。无参数 `status` 只列活动认领，判断可用性还需查 Herdr 实时布局、
  运行时状态和绑定归属。
- 共享池尚有空位，脚本 `new shared` 会优先在原池分屏。为单独建池，使用 Herdr 原生
  `tab create` 创建 `review-pool-02`（`w1M:tD`），再用 `pane move` 将初始 shell
  `w1M:pJ` 移到 `review-pool-01`（`w1M:tB`）右侧。源 tab 自动关闭，两个终端身份
  和左侧 Pi 会话保持不变。右侧 shell 占一个 pane，尚未启动 Reviewer。
  本轮未触发脚本满 4 席后的自动分流。
- 在作者侧执行 `new private rv-pi-07 --author-pane w1M:pH`，复用此前的席位名。
  Herdr 布局显示作者原 tab 内左右等宽分屏，左侧为作者，右侧为新建的 `w1M:pK`。
  只读核对 `private_seats`，新终端绑定到当前作者终端。确认空闲 shell 后通过
  `herdr agent start` 启动全新 Pi，状态栏显示 `(cc-switch-zhipu-glm) glm-5.4 • high`、
  上下文 0.0% / 1M。`agent get` 显示 idle、可接单，建席后 `status` 仍为 `[]`。

本轮止于接单前。暂存区为空，按脚本实现，commit 派发会因 `empty staged diff` 停止，
未实际触发。未派发 commit 或 PR，未验证 ACK、回执、复审、清理交还或显式目标失效时
拒绝回退。分屏依据 Herdr 布局核验，评审中的用户端可见性待补，A9 保持未勾选。

## PR #81 手动关窗后的席位对账

2026-12-18，复核前两轮记录。Claude Code 关于绑定残留的观察成立，关于原作者一定会被
阻止建席的推断需要更正。`store.owner(author.terminal_id)` 查询的是作者终端自身是否被
登记为自用 Reviewer。旧 Reviewer 的绑定以其终端为键，通常不阻止同一作者再次建席。
复用名称也不会自动删除旧绑定。

本次补入 `seats`、`retire` 和 `prune`。Agent 决定退役对象，脚本不监听关窗事件。
显式退役核对两端终端 ID。批量清理比对全实例工作区计数与 pane 列表，复查终端是否重现，
再以 SQLite 事务校验原绑定与活动认领。关窗和请求终止分开确认。

- 实机。活动请求为零，6 条自用绑定两端均已消失。`seats` 报 6 条 `stale`，
  `prune` 预览与之相符。在本机私有目录备份绑定后执行 `prune --apply`，实际清除 6 条。
  再查席位、活动认领和清理候选均为空，逐行对比 8 条历史请求完全一致。未改动任何 pane。
- 隔离测试。模拟 Herdr，使用真实 SQLite 和子进程，覆盖评审中手动关窗、退出后恢复、
  作者退出、跨工作区移动、清单缺失、重复执行、清理期间新增认领和绑定变化时整批回滚。
  本轮未启动 Reviewer，未派发评审。A10 的清理已验证，A9 仍待现场完整派发。

## PR #81 原作者 tab 内的私有派发

2026-12-18，核对 Codex 会话与 `w1M:p1` 一致，Herdr 默认调用方仍失效。
`workspace`、`new private rv-pi-08` 和 `send private rv-pi-08 Pi:glm-5.4 commit`
逐次传入 `--author-pane w1M:p1`。工具提示调用方未知，采用声明的作者。
Herdr 报告原 `1Codex` tab（`w1M:t1`）左侧为作者，右侧为新终端 `w1M:pM`，
两侧各宽 103 列。未另建 tab。此处依据布局数据，用户目视证据见前述 Claude Code 演练。

Pi 状态栏为 GLM-5.4 high，初始上下文 0.0%。`seats` 依次报告 `offline`、
`available`、`busy`。请求 `2cdd3a93` 的 ACK、PASS 及作者侧 `verify` 均对应
父提交 `2d7140d`、暂存树 `58adc29`。全量评审覆盖 10 个文件，24 项测试连续四轮通过。
据此补齐 A9。此轮仅为提交前互审，不代替新 head 的 PR 评审。
