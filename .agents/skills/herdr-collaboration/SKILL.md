---
name: herdr-collaboration
description: 'Use when 选择外部 Agent 评审、用 Herdr 定位工作区、创建与复用评审 pane、启动 reviewer、派发或接收评审、复审、compact 回池或恢复异常认领。'
---

# Herdr 评审协作

评审结论、互审独立性、评论和署名按 [review-protocol](../review-protocol/SKILL.md)。
操作前读本机 `herdr --skill`，核实 CLI 版本，不向用户正在工作的终端注入命令。

## 触发与入口

- 选择外部 agent 评审后，再检测 `test "${HERDR_ENV:-}" = 1`。检测失败时告知作者，由人选择人工评审或移入 Herdr。
- 现行 Herdr 派发只从空闲且名称完整匹配 `^rv[0-9]*$` 的旧席位中选人，例如 `rv`
  或 `rv2`。指派时在席位名追加任务号。commit 级结果走会话，PR 级先发正式评审评论
  再走会话提醒。任务结束后清理上下文，将名称恢复为原席位名。
- 演练新版派发时，按 [herdr 协作提案](../../../docs/proposals/herdr-collaboration.md)
  发现和认领固定名称席位。现行派发排除 `rv-<harness>-<序号>` 席位，演练排除旧席位。

## 固定席位演练（SPEC-0003）

仅在明确选择演练时使用。作者在仓库根执行 `node scripts/herdr-review.mjs --help` 查看子命令。
旧入口仍只派发到 `rv`、`rv2` 等旧席位。演练入口只派发到 Herdr 可识别的固定名称 agent，
以下示例假定用户已选择 Pi、模型与推理强度，并授权相应评审。按本机 `herdr --skill` 核对 CLI。

### 配置与布局

1. 确认位于本机 Herdr 会话后，在项目 workspace 操作。以同一系统用户运行，使用仓库
   锁定的 Node 24。先运行 `node scripts/herdr-review.mjs workspace`，核对调用方 workspace、
   tab、pane 和目录。创建、绑定和派发时，工具会核对调用方前台目录与命令目录的 Git 公共目录。
   不一致或无法确认时停止，从目标仓库内的作者 pane 运行。切换焦点不会改变调用方。
   仅为已确认的项目作者创建席位时，可先执行
   `node scripts/herdr-review.mjs workspace --author-pane <作者pane-id>` 核对目标，
   再在 `new private <席位名>` 或 `new shared <席位名>` 后追加同一组参数。
   用 `herdr pane list --workspace <工作区ID>` 查实作者身份与目录，不能仅凭焦点选择。
   自用席位绑定目标作者终端，共享席位进入该作者所在工作区的池。此选项不适用于
   `bind` 或 `send`，实际评审仍由符合归属要求的作者发起。
   首次运行 `node scripts/herdr-review.mjs init "$HOME/.local/state/learnfolio-review"`。
   工具在本机 server socket 旁创建 `.learnfolio-review` 后缀的符号链接，指向绝对路径的
   私有目录（0700）。同一实例的所有 worktree 共用该配置。缺少配置或目录冲突时停止。
   配置链接悬空时先恢复原目录。只有确认所有旧请求均已终止、无须恢复旧记录时，才可由
   操作者移除该失效链接并重新初始化。
   请求及回执存于该目录的本机 SQLite，含工作树路径和评审摘要。不要入库、跨机共享或在
   有活动认领时移除配置。只在互信的本机会话中运行，身份键由评审者声明。
2. 先查同一 workspace 内的候选和 `status` 活动认领。优先复用归属、模型、强度及互审资格
   均匹配且已完成清理的空闲席位。没有合适席位或明确要求全新上下文时再创建。共享席位用 `node scripts/herdr-review.mjs new shared rv-pi-02`。工具在项目 workspace
   的独立 `review-pool-01` tab 中创建 pane，每个 tab 默认最多 4 个，第 5 个分流至
   `review-pool-02`，不移动旧席位。自用席位用 `new private rv-pi-01`，在当前作者 tab
   内分屏并绑定作者终端。已有自用席位仅由其创建者在同一 tab 用 `bind rv-pi-01` 绑定一次。
3. `new` 只准备带标签的 shell。确认返回的 pane 处于空闲 shell 后，例如执行
   `herdr agent start rv-pi-02 --kind pi --pane <pane-id> -- --model <本机提供方>/glm-5.4 --thinking high`。
   核对模型、运行时和可接单状态。pane 标签用于辨认，派发按固定 agent 名解析身份。
   共享席位跨作者可用，自用席位仅限绑定作者。不要把普通工作 pane 直接改名接单。

### 运行时适配

- 派发 Agent 确认用户指定的 harness、供应商、模型、思考强度与费用边界。用本机
  `herdr agent start --help` 和目标 CLI 的帮助查可用选项。仅在可确认的空闲 shell
  启动新会话。需要纯净上下文时新建，不载入历史。没有匹配席位时不要改动他人的会话。
- 既有席位与新席位均须在每轮投递前通过 `herdr agent get <席位名>` 核对位置、运行时和就绪状态，
  并用运行时状态栏或自省命令核对当前模型和强度。Pi 可用 `herdr agent read <席位名>` 查看
  状态栏。仅有启动参数、席位名或签名不足以证明配置。无法确认或不匹配时停止并报告；
  不静默降级、增加费用或猜测参数。Herdr 不识别的运行时不得伪装成固定席位。
- 同一 Herdr 实例的参与者应使用同一版本的派发工具。跨工作树调用时使用发起方脚本的
  绝对路径。先排空旧版活动认领，避免旧版释放逻辑绕过清理保护。

### 派发与验收

- 作者执行 `node scripts/herdr-review.mjs send private rv-pi-01 Pi:glm-5.4 commit`，
  或 `node scripts/herdr-review.mjs send shared rv-pi-02 Pi:glm-5.4 pr <编号>`。
  先核对 commit 互审独立性和 PR 评论授权。保留返回的请求 ID。
  commit 快照使用 `git write-tree`，会将树对象写入 Git 对象库，不改变暂存内容。
- 正常只有派发、同轮 ACK、完成回执三条消息。评审者按收到的命令先 `ack <ID>`，
  对照返回快照继续审查。两个回执写入同机请求记录，作者用 `status <ID>` 读取，
  不向正在工作的作者 pane 注入按键。遇漂移或材料无法读取则终止，其他异常用
  `abort <ID> "原因"`。重派须用新 ID。
- commit 级审固定的父提交与暂存树，全量审查后用
  `finish <ID> Pi:glm-5.4 PASS "发现摘要"`（有阻塞则用 BLOCKED）。作者在提交前
  `verify <ID>`，确认 PASS 后把 `Reviewed-by` 写入整份暂存区生成的提交，勿用
  `git commit -a` 或按路径提交。提交后立即执行 `verify <ID> "$(git rev-parse HEAD)"`。
  父提交、tree 或署名不符时停止推送，按授权纠正署名并对实际内容重新评审。
- PR 级在发布前用 `check <ID>` 复核 head 与标题和描述的哈希。按 review-protocol 发布评论，
  使用 `gh pr comment` 发布正式状态，链接须含 `#issuecomment-`。同账号的
  `gh pr review --comment` 摘要链接不用于回执。正式状态额外单列顶格 `request <ID>`，再执行 `finish <ID> Pi:glm-5.4 PASS "<正式评论链接>"`
  （有阻塞则用 BLOCKED）。作者用 `verify <ID>` 复查 PASS 和评论。合并仍须满足全部原有停点。

### 复审和交还

以下子命令均接在 `node scripts/herdr-review.mjs` 后。用 `status` 查活动认领。
收到回执后等待原会话可接单，不在其工作期间输入按键。

1. 认领后向用户报告 workspace、tab、pane 和席位名。核对终端后执行
   `herdr pane rename <pane-id> "<席位名> · <任务短名>"`，保持 agent 名不变。
2. 同一作者对同一工作树的提交或同一 PR 连续复审，用 `repeat <上一轮ID> commit`
   或 `repeat <上一轮ID> pr <编号>`。保持上下文，原子交接认领。新 ID、快照和回执独立。
   发前复查失败时原轮仍占用，查 `status` 后处理。新任务、换模型或换对象前先交还。
3. 交还时先执行 `cleanup <ID>`，保留返回的 `cleanup.token`。进入 cleaning 后继续独占。
   确认原终端、进程和可接单状态，记录当前输出位置，向 Pi 执行一次
   `herdr agent prompt <席位名> "/compact"`。检查新增输出中本次成功结果，复核会话
   身份与就绪状态。仅凭 idle、发送成功或旧成功记录不能放行。其他运行时按实测能力清理。
   压缩保留摘要。失败、超时或无法确认时保留占用，先核实，不重复发送。
   若 Pi 明确报告 `Nothing to compact (session too small)`，确认评审已结束、结果已保存且
   无需保留上下文后，可在原进程执行一次 `/new`。这会清空当前会话。核实新会话欢迎页、
   空上下文、配置和进程身份。没有可靠证据或身份发生变化时继续隔离。
4. 清理成功后用 `herdr pane rename <pane-id> <席位名>` 恢复标签，执行
   `release <ID> --cleaned <token>`。明确新建空会话的改用
   `release <ID> --new-session <token>`。这是操作者对本轮清理结果的声明。脚本核实认领、
   操作者、原会话、就绪状态及标签，不解析压缩输出。保留进程、pane、共享 tab 和配置。

### 异常恢复

- 首轮发前失败自动释放。投递不明、超时或作者退出时按请求 ID 核实旧请求和清理操作已停止。
  跨 workspace 后按 terminal ID 追踪原进程。无法核实时保持占用，不能仅凭超时或空闲重派。
- 原会话仍在时，恢复原 agent 名，核实旧操作者已退出后由接管者执行
  `cleanup <ID> --confirmed-stopped`，旧 token 失效。先核实已做的清理，再按上文交还。
  已进入清理阶段的原操作者用 `status <ID>` 恢复进度，不要盲目再次压缩。
- 仅在确认尚未投递的 reserved 残留，或原 pane 与进程均已退出且请求不可能再执行时，
  才用 `release <ID> --confirmed-stopped`。原进程退出但 shell 仍在时，请所有者核实
  并关闭残留 pane 后再回收。正常交还不关闭 pane。

来源：SPEC-0003、[Herdr 协作提案](../../../docs/proposals/herdr-collaboration.md)。
