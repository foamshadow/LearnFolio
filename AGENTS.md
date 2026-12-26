# AGENTS.md

本文件是 LearnFolio 仓库规范的真源，对所有成员（人类与 AI agent）生效，无豁免权。
修改本文件必须走 PR（见"规范变更"）。

> 渐进补入：本初版只含建仓即生效的规则。t2 已补"Go 分层纪律 / 契约与生成物 / 工具版本"；
> t3 已补 lefthook 本地钩子（配置纪律见「工具版本 · 本地钩子与 lefthook 配置纪律」；钩子实现见 `lefthook.yml` 与 `scripts/hooks/commit-msg.sh`）。

> 信息分层已毕业（ADR-0014，D2 清单由 ADR-0016 更新；提案 docs/proposals/agents-info-layering 已 adopted）：
> 提交与推送、评审、Herdr 协作、文档写回、多工作树、分支操作与同步、远端重写对齐七类规程的操作步骤以
> `.agents/skills/` 下的项目 skill 为真源，本文只留其硬约束与指针；其余规程仍在本文。

## 流程骨架（每步的停点见「强制停点表」，细则按触发读 skill）

0. **新任务——任务范围确认**：可先只读调查；取得用户对任务范围的明确确认前，不建分支、不建工作树、不改工作区
1. **启动确认**：同批展示拟用分支名、基线、工作树路径或沿用方案，分别申请 `auto-commit` 与 `auto-push`；
   用户确认后才创建分支 / worktree 并开始实施。分支命名与方向见「分支与版本」；并行任务先读 skill `worktree`（`.agents/skills/worktree/SKILL.md`）
2. **写代码**：受硬约束（工具链边界、Go 分层、契约与生成物）
3. **自证**：跑「验证命令」表
4. **提交 / 推送 / 开 PR**：先读 skill `commit-push`（`.agents/skills/commit-push/SKILL.md`），再逐项过停点表的提交与推送各行；trailer 与 scope 见「提交词表」
5. **PR 创建后**：按清单 1 写回（先读 skill `docs-writeback`：`.agents/skills/docs-writeback/SKILL.md`），PASS 前完成；评审与修正先读 skill `review-protocol`（`.agents/skills/review-protocol/SKILL.md`）；外部 Agent 编排另读 `.agents/skills/herdr-collaboration/SKILL.md`
6. **合并**：先读 skill `branch-sync`（`.agents/skills/branch-sync/SKILL.md`），取得合并授权后执行；打 tag、`dev → main`、回滚另过「破坏性操作」停点，hotfix 与 backport 的操作同见该 skill

## 强制停点表

操作分级（ADR-0007）：读 / 改自主；commit 须**提交前告知**（获 auto-commit 时）或逐条审批（`wip:` 免审）；`docs/*` 提交须确认；**push 须许可**（获 auto-push 时任务内免逐次审批，每次 push 后报告）。
到达任一停点即停，取得该行「放行条件」所列结论后才继续受其约束的操作；标「无需等待回复」的行是每次必做的义务。
流程骨架只引用本表，不另作摘要。

| 停点 | 触发时机 | 放行条件与现行确认者 | 范围或豁免 |
| --- | --- | --- | --- |
| 任务范围确认 | 新仓库任务准备启动，或已确认范围发生实质变化 | 与用户协商，取得用户对完整任务范围（或新增范围）的明确确认 | 协商期间可只读调查；确认前不建分支、不建工作树、不改工作区。首条指令已完整写明目标、交付物与边界并明确要求开工时，视为范围已确认——直接进入启动确认并在启动方案里同批复述范围；指令含糊、有待定取舍或范围实质变化时才单独协商 |
| 启动确认 | 范围确认后、创建任务分支或 worktree 前 | 同批展示拟用分支名、基线和工作树路径或沿用方案，分别申请 `auto-commit` 与 `auto-push`；用户确认启动方案后才创建并实施 | 两项权限独立授予、均为任务级（按确认的任务与工作树记录，可分别撤销，任务结束失效）；未授予的操作走下列逐次停点 |
| SPEC 就绪 | 将 spec 推进到 `ready` 前 | 至少一名非作者核心成员批准 | SPEC-0001 的 bootstrap 例外随该 spec |
| 提交前告知 | 每次提交前（含 `wip:`，与是否获 auto-commit 无关） | 无需等待回复——提交前告知：改了什么、为什么、几个（auto-commit 省等待，不省告知） | 禁止静默连续提交 |
| `docs/*` 提交 | 每次提交前 | 展示实际待提交的文件清单和关键改动，取得用户对该批内容的明确提交确认 | 启动确认、计划认可和 `auto-commit` 均不构成提交确认（ADR-0014 D5）；一次确认可覆盖多个提交，超出已确认范围的改动须重新确认 |
| 其他提交 | 未获 `auto-commit` 的提交前 | 逐条取得用户审批 | `wip:` 免审批；获得 `auto-commit` 时免逐条审批 |
| 常规 push | 未获 `auto-push` 的每次 push 前 | 取得用户对该次推送的许可 | 授权仅在本任务和本工作树内有效，可撤销；获 `auto-push` 后免逐次审批，仍须每次 push 后报告 |
| rebase 前备份 | 任何 rebase 前（`git rebase dev` 同步与 `rebase -i` 整理均算） | 无需等待回复——rebase 前先 `git branch backup/<branch>-<时间戳>` | 无豁免 |
| 整理提交历史 | 执行 `rebase -i` 整理门前 | 人类执行或确认 | `docs/*` 走 squash 路径，不走整理门 |
| Commit 级互审 | 本次提交采用提交前互审时 | 由符合互审独立性的评审者审完整个待提交内容，通过后随提交写入 `Reviewed-by`（细则见 skill `review-protocol`） | 现行为 opt-in；内容变更后须重审，内容不变的改写可保留原评审 |
| PR 评审 | PR 准备合并前 | 取得符合评审协议（skill `review-protocol`）的 `REVIEW: PASS`，并满足适用的核心成员评审要求 | PASS 绑定 head、标题和描述，快照变化须重新 PASS |
| PR 合并授权 | 完成写回并取得有效 PASS 后、执行合并前 | 取得人类明确合并授权并满足 CI 门禁；`dev → main` 由人类执行或确认，遵守核心成员收口合并权 | 评审结论和合并授权各自成立 |
| 破坏性操作 | 执行 force push、打 tag、`dev → main` 合并或 `git revert -m` 前 | 人类执行或确认；走撤回流程时须有人类所有者明确批准并满足撤回窗口条件（ADR-0010） | 任务级 `auto-push` 不覆盖 force push；force push 一律 `--force-with-lease --force-if-includes` |
| 远端重写后的本地对齐 | 已确认 dev 被重写、准备 `reset --hard` 对齐前 | 经人类确认（前置自检见规程） | 有未提交改动先留存，无法留存则停止对齐；规程见 skill `remote-rewrite-alignment`（ADR-0012） |
| 无人在场 | 启动已确认的任务进行中、到达需确认的停点而用户不在场 | 无需等待回复：只做现行规则允许免审的本地 `wip:` 提交，不推送；用户回来后报告并补申请两项授权（ADR-0007 D8） | 只适用于启动已确认的任务，不得以无人在场为由跳过范围确认或启动确认。D5 先于 D8：`docs/*` 内容未经确认时改动留在工作区，等用户回来确认后再提交 |

确认者资格以现行规则为准：Phase 0 起，破坏性操作由人类执行或确认；agent 确认链孵化中，见
proposals/agent-confirmation-chain，毕业后取代相关条目。责任链演进后，确认者可按操作由人类或获授权的上级 Agent
担任，资格与独立性随该规则更新；在此之前，明确要求人类或核心成员的停点继续由相应人员确认。
核心成员资格见「协作模型」的合并权限条。

## 流程规程索引（已迁入 skill 的规程）

七类规程的操作步骤以所列 skill 为真源（改动同本文件）；此处只留硬约束。冲突时，停点、授权边界与词表以本文件为准，
操作细节以 skill 为准。

### 提交、推送与开 PR

- 每条提交都必须带 trailer（见「提交词表」）
- 整理不是 squash，禁止把整个任务压成一个提交
- **approved 后不再改写**，要改退回重审
- 程序真源：`.agents/skills/commit-push/SKILL.md`（总纲、写提交、PR 前整理、推送与开 PR）

### 评审（review）

- `REVIEW: PASS` 是评审结论，不是 GitHub approval；合并前须取得有效 PASS（停点「PR 评审」）
- PASS 后 PR 标题/描述冻结：任何编辑作废 PASS，必须重新 PASS 并重新快照
- 人类授权后 agent 可执行合并（跑脚本）；未授权不得 merge
- 程序真源：`.agents/skills/review-protocol/SKILL.md`（评审协议、commit 级评审署名）

### Herdr 协作

- 选择外部 Agent 评审后或管理 Herdr 评审席位时，先读 `.agents/skills/herdr-collaboration/SKILL.md`（ADR-0016）
- 评审停点、互审资格和署名规则照常适用。固定席位仍为显式演练入口

### 文档写回

- **任务 PR 的文档写回窗口 = PR 创建后、评审通过前**；合并后才发现遗漏 = 执行差异，记 journal 并在后续文档 PR 补，不改写已合入的账本行（approved 后追加会因 Dismiss stale approvals 作废审批）
- 边界外发现 = 执行差异唯一通道——**无尾随通道**（二值判定：窗口内更新，或记录"无需更新"一句话理由）
- 清单 1（合并请求停点五项核验）：SPEC 窗口闭合 / 复述面 / 登记面 / journal 封账 / 终态就位
- 程序真源：`.agents/skills/docs-writeback/SKILL.md`（写回窗口、清单 1 逐项、清单 2、各项例外）

### 多工作树（worktree）

- 同一仓库允许多工作树并行（多个 agent / 多任务的物理隔离）。**一条分支只能在一个工作树里 checkout**；工作树只影响本地检出的分支，不改变远端、PR、CI 与分支保护的任何规则。
- 并行任务必须进工作树，单人串行时可临时在主树切分支，但不得与任何工作树占用同一分支
- **禁止**对他人活跃工作树执行 `remove --force` / `prune`；禁止进入他人工作树执行 commit / rebase / checkout / 删除分支；`git gc --prune=now`、修改 hooks 或仓库级 config 前先确认无其他活跃工作树
- 授权：auto-commit / auto-push 按工作树各自申请、不跨工作树继承（ADR-0007）；一个工作树的 agent 不得代另一个提交或推送
- 程序真源：`.agents/skills/worktree/SKILL.md`（创建、upstream、锁、清理、并发与运行态隔离）

### 分支操作与同步（branch-sync）

- feat 同步 dev 仅在冲突或 ci-ok 红疑基线时进行；同步即作废 approved 需重审
- hotfix 合回 main 并 tag 后，必须经 `backport/` 分支回流 dev，禁 cherry-pick
- dev 的 push CI 红 = 语义冲突落地：暂停后续合入，开 `fix/` 修复或 `git revert -m 1` 回滚
- 程序真源：`.agents/skills/branch-sync/SKILL.md`（执行合并、同步 dev、hotfix 与 backport、dev push CI 红处理、release tag 打点）

### 远端重写对齐（remote-rewrite-alignment）

- 已知 dev 被重写（`pull --ff-only` 失败 / diverged / push 被非 fast-forward 拒）时不得自行对齐：经人类确认（停点表「远端重写后的本地对齐」）后才可 `reset --hard`
- 工作树脏时不得直接 reset——未提交改动先留存，无法留存即中止并提示人类
- 程序真源：`.agents/skills/remote-rewrite-alignment/SKILL.md`（触发判别、`backup/*` 对齐提示、改动留存与对齐步骤）

## 仓库身份

- 仓库：github.com/foamshadow/LearnFolio
- Go module：github.com/foamshadow/learnfolio（小写不可逆：tag + GOPROXY 缓存后固定）
- Node 命名空间：@learnfolio/*（与 module path 对齐）
- 结构规则一句话：apps/* 是会被部署的东西，packages/* 是会被 import 的东西，
  apps/api 是唯一碰数据库的地方，契约生成物唯一来源是 task gen；
  docs/ 是工程文档真源，apps/api/docs/ 是契约生成物落点
- 仓库若为 private：设 GOPRIVATE=github.com/foamshadow/*
- 流程规则谱系：harmony-wechat / foampray 继承裁剪的判据与来源见 ADR-0008；原「继承条款」复写层已解散（信息分层毕业批，逐条对账见 journal `2026-12-08-foamshadow-agents-layering-graduation.md` 附录归档），义务落位于各自然节

## 工具链边界

- Node 侧（apps/web、packages/*）：pnpm 命令，在对应目录内执行
- Go 侧（apps/api）：go 命令，在 apps/api 内执行
- 双侧命令不得越界执行

## 文档体系（docs/）

- 六类：specs/（受控：draft → ready → done / superseded / abandoned）、adr/（正文不可变；
  status 单向流转 accepted → deprecated / superseded）、journal/（年份分组，一篇 = 一个事件；
  记录完整开发经历——事件、事故、决策讨论、复盘、执行差异；可变层，谁经历谁写；
  写回边界 = 最后一次 push，PASS 与合并属边界外走下一事件；粒度 = 提炼教训 + 评论层索引，
  不逐轮复述；版本级审查历史走「审查记录」表（格式见 journal 模板）——ADR-0013）、
  learning/<作者键>/（可变：事故驱动笔记）、guides/（可变：教学与剖析文档——
  "我要学会 X"对 learning 的"X 撞了我"）、proposals/（孵化区：想法的第一落点，
  不占编号，毕业才进正式层）
- 跨文档引用一律用编号或路径，可到条目级（SPEC-0001-A3）；仓库内文档不引用仓库外记录
- 编号分配：起草前 fetch 取 max+1；specs ready / ADR accepted 即冻结编号与文件名；draft 状态的**编号文档**
  （specs / adr）不得被引用（提及用标题）——改号成本因此为零；无编号文档路径即标识、
  可被引用，但 proposals 的 slug 一经创建即冻结（内容随便改，文件名不改）；
  废弃不删文件只改 status（目录即登记簿）
- 方向变更 = 新编号取代链（supersedes / superseded-by，仅指直接取代者）；**部分取代只挂正向链**（旧文档标 deprecated、不填 superseded-by；反查用新文档的 supersedes）；
  语义变更走尾部"变更记录"追加（历史不删）；验收条目 append-only（废弃划掉留槽），
  **如实记账**——受限 / 跳过 / 缺失都入账，不粉饰
- **变更链同 PR 同步**：改 spec 同批改下游文档与验收
- spec 的 ready 须至少一名非作者核心成员批准（bootstrap 例外仅 SPEC-0001，已记录于该 spec）
- 作者键在本文档登记、永不更改、与 GitHub 用户名解耦；状态与标签词表见 docs/README.md（闭合）
- learning 与网站内容解耦：发布 = 显式蒸馏进独立内容源 `apps/web/content/`（ADR-0015），本目录不直通网站

- 新文档类型：加目录 + _template.md + 在 docs/README.md 地图登记一行

## 分支与版本

分支八类（含 SPEC-0004 试点）。命名约束（D/F 冲突防护：git ref 存储为文件路径，分支 `feat` 与目录 `feat/` 不能共存）：**main 与 dev 是仅有的两条长存分支**；任何新建分支不得取 main / dev / feat / fix / hotfix / backport / docs / learn 的**单段名**，也**不得以 `main/` 或 `dev/` 为前缀**（与长存分支 D/F 冲突）；`feat/` `fix/` `hotfix/` `backport/` `docs/` `learn/` 前缀合法（前缀本身不是分支，是目录）：

- main：产品库。只接受 --no-ff 合入；只接受收口 PR 与 hotfix PR
- dev：受控库，单条集成分支（Phase 串行无需多线）
- feat/spec-N-tM-短名：任务分支，从 dev 切出，PR 回 dev（tM = spec 任务分解节任务号）
- learn/spec-N-tM-batch-K：学习聚合分支，K 为不复用的正整数；成员分支在其后追加
  `-<作者键小写>`。成员只向同任务同批聚合分支提同仓 draft PR，标题
  `评审 learn spec-N-tM-batch-K-作者短名：一句话`。只由聚合分支向 dev 提合并 PR。
- fix/spec-N-tM-短名 | fix/spec-N-短名 | fix/<scope>-短名：dev 上的修复，
  与 feat 同层同流程（锚点三级：在飞任务 / 已合入 spec / 无 spec 归属取 scope 白名单）
- hotfix/<scope>-短名：从 main 切出，修已发布基线（必然无 spec 锚）
- backport/<短名>：hotfix 回流 dev 的载体（dev 必 PR 且禁 bypass，"在 dev 上直接
  git merge"不可执行）——从 dev 切出，`git merge <hotfix tag>`（tag 永久自解释，
  优于已删分支的裸 SHA），PR 回 dev
- docs/<短名>：纯文档改动（`docs/**`、根文档，以及只含规程 Markdown 与投影软链的 `.agents/skills/**`、`.claude/skills`；skill 含可执行代码时按原分支规则分类），从 dev 切出，PR 回 dev，**squash 合入**——
  单意图，落地为一条普通提交（无 merge 节点，见 ADR-0005；提交数不限，ADR-0010）

分支名固定两段 `前缀/短名`，名称内不得再含 `/`；短名段为 ASCII kebab-case：`^[a-z0-9]+(-[a-z0-9]+)*$`（如 `feat/spec-0001-t2-api-healthz` 的短名段 = `spec-0001-t2-api-healthz`）；前缀取上述八类之一

SPEC-0004 试点从 `spec-0004-t3 learn-pilot-rules` 合入 dev 生效。每个 feat 在首次提交前保存
实际起点，产品 PR 署名前独立写 `Feat-Base: <完整 dev SHA>`，同步后保留原值。仅起点包含
试点规则合并的任务可开批。未结束批次依赖的公开参考历史须在改写或未合入即删除前远端备份，
记录并验证可取回。详见 skill `worktree`、`branch-sync` 与 docs/guides/learn-finalize.md。

成员 PR 保持 draft，经有效 Agent PASS 后按已审 SHA 逐人回收，禁止直接合并。成员实现
历史可公开追溯，产品树只新增登记笔记。回收仍过提交与推送停点，聚合合入 dev 须封批、
终审 PASS、CI 及人类授权。成员评审与失效条件见 skill `review-protocol`。

合并与同步（操作规程见「流程规程索引 · 分支操作与同步」；完整机理与决策链见 ADR-0003）：

- 合入策略分两类（ADR-0005）：**代码任务一律 --no-ff**（settings 保留 merge commit 并物理强制）；
  **纯文档 PR 走 squash**——`docs/*` 分支、单意图，落地为一条普通提交、无 merge 节点；提交数不限（ADR-0005 / ADR-0010）；
  **不得开启** Require linear history（与 --no-ff 互斥），rebase merge 保持关闭
- merge message = PR 标题 + 平台附加的 ` (#N)`（settings 设 Default to PR title、正文留空；2026-11-14 实测），六种格式：
  `合并 spec-N-tM 短名：一句话`（feat→dev）/ `合并 fix 短名：一句话`（fix→dev）/
  `合并 hotfix 短名：一句话（发布 vX.Y.Z）`（hotfix→main——缺此变体则首个 hotfix PR
  会被自己的 CI 拦死）/ `合并 hotfix 短名：backport 自 vX.Y.Z`（backport→dev）/
  `合并 Phase N 收口：vX.Y.Z`（dev→main）/
  `合并 learn spec-N-tM-batch-K：一句话`（学习聚合→dev）；PR 标题与方向由 CI 检查
  （含 docs 与成员评审共八种，见 SPEC-0001-A5 变更记录及 SPEC-0004-A2）；
  **合并界面不得手改 message 字段**（Default to PR title 已预填，手改 = 账本行失守）
- 文档 PR 无 merge 提交：PR 标题即落地提交主题，GitHub 同样追加 ` (#N)`（实测：`docs: … (#3)`），
  账本行 = 该提交；squash 的标题 / 正文取自 PR 标题与描述，描述末尾同列 `Assisted-by` trailer（见 ADR-0005）

版本号与 tag：

- vX.Y.Z 只在 main；**X = 主版本：0.x 为开发期，首次公开上线置 1.0.0（首次公开
  稳定，非不兼容变更），其后 X+1 仅当出现不兼容变更，X+1 时 Y / Z 归零**；Z = 仅 hotfix 自增；
  **Y = 收口时显式指定并记录于收口 journal**。约定：Phase 0 → v0.1.0；
  Phase 1（首次上线）→ v1.0.0；其后每收口 Y+1
- tag 一律 **annotated**，message 首行两种格式：收口 `vX.Y.Z — Phase N 收口：一句话`、
  hotfix `vX.Y.Z — hotfix <短名>：一句话`；正文收口列覆盖 SPEC、hotfix 列变更摘要与
  backport PR 号；推送显式 `git push origin vX.Y.Z`（`--follow-tags` 依附常规 push、
  会连带推当前分支——合并发生在远端时本地 main 落后，行为不可预期；显式 refspec 只推 tag）
- **release tag 打在发布内容的代表 commit**（`git fetch` 后取 `origin/` 引用打点，不依赖本地新鲜度）：
  收口 tag 打 merge commit = `origin/main`，hotfix tag 打 hotfix tip = `origin/main^2`；
  Phase 1 部署的版本号一律以 main 侧为准或显式注入——机理与操作见 skill `branch-sync`

- 收口后 **dev 不追平 main**（ff 追平会覆盖任务史读法）——分叉是常态

三层历史读法：

- main 第一父链 + tag = 版本史（Phase 级；hotfix patch tag 打在 hotfix tip = merge
  第二父，不装饰此链——查 patch 版本用 `git tag -l` / `git tag --contains`）
- dev 第一父链 = 任务史 + backport 事件 + 文档单提交（merge 节点按 message 前缀区分；文档提交以 `docs:` 前缀识别）
- feat 全量提交 = 过程史（逻辑步骤级）；合并后自动删除分支不丢过程史

## 协作模型（任务真源与权限）

- 协作闭环（不依赖 Issues）：SPEC 评审通过（人类核心成员）→ 切任务分支
  feat/spec-N-tM-短名 → PR → 人类核心审查（非实现者）→ --no-ff 合入 dev

- GitHub Issues / Projects 为可选执行追踪层：任务真源是 spec 的任务分解节

- 任务状态面板（Obsidian，仓库外）：**不属于项目内文件**——不入库、不占仓库路径、
  非规则/账本真源（任务真源 = spec 任务分解节）；agent 可按用户指定的位置即时重新
  生成（内容 = 当前 repo 状态快照），刷新时机由约定触发（现约定：每次合并 PR 后）

- 合并权限：3 名核心成员拥有 spec 评审权与收口合并权；非核心成员提 PR 由核心审
- feat 分支寿命 > 3 天或提交数 > 30 = 任务粒度过大信号，拆 tM 而非加子分支垫层

## 提交词表（trailer 署名与 scope）

- conventional commits 适用面：合入 dev/main 的内容；feat 内 WIP 豁免；
  scope 白名单：web / api / infra / ci / docs / deps

### agent 署名（`Assisted-by`，opt-out）

- **每条提交都必须带 trailer**：agent 参与的写 `Assisted-by: <harness>:<model>`，纯人类提交写
  `Assisted-by: none`；缺席即判定违规——opt-in 下 CI 只能校验格式、不能校验存在性，漏写不可检测
  （2026-11-14 首提交事故的直接成因）
- 位置 = commit message **末尾的 trailer 块**（`git interpret-trailers` 可解析处；正文出现不算）；
  键名大小写敏感；值 ASCII 无空格；多参与方各一行（键可重复），行序 = 参与顺序、**不表达权重**
- 示例：`Assisted-by: DSH:deepseek-v4.1-flash-1017`（model 用登记表键，快照后缀照抄）；纯人类提交
  `Assisted-by: none`
- 重写语义（trailer **跟内容走，不跟操作走**）：无冲突 rebase / fixup / squash 原样随行；冲突解决者
  追加自己一行；整理执行者不记；**merge commit 不记**——平台生成的合并提交不注入内容，与整理执行者同理，
  审计与 CI 校验均以 `git log --no-merges` 为准（2026-11-14 实测：GitHub 生成的 merge commit 无法携带 trailer）
- `author` / `committer` 恒为人类；来源是**声明（claim）非证明（proof）**，不得用于归责或能力认定
- 身份来源：agent 自述 + 配置查证（harness model 配置 > 系统提示 model id > 自省命令）；信源冲突或
  精确不到版本粒度时**问人，不猜**
- 强制两层：`commit-msg` 钩子（t3 落地）fail-closed（缺 trailer 即中止，**不代填**——静默补 `none` 会把 agent
  提交误标为人类提交）；t0 CI 逐提交正则校验（唯一能挡 `--no-verify` 的一层）；PR 描述同列该串（与 trailer 互补）
- 校验正则：`^Assisted-by: (none|[A-Za-z][A-Za-z0-9]*:[a-z0-9][a-z0-9.-]*)$`；决策理由见 ADR-0004

harness 键（闭合登记；新值 = 本表加一行 + PR）：

| 键 | 全称 |
| --- | --- |
| `DSH` | DeepSeek Harness |
| `ClaudeCode` | Claude Code |
| `ZCode` | ZCode（GLM） |
| `Pi` | Pi |
| `Codex` | Codex（OpenAI） |

model 键（= 官方 API id 的 kebab-case 小写；快照后缀照抄，不自行附加日期——commit date 已在提交里）：

| 键 | 官方全称 |
| --- | --- |
| `deepseek-v4.1-flash-1017` | DeepSeek-V4.1-Flash-1017 |
| `deepseek-v4.1-flash-1214` | DeepSeek-V4.1-Flash-1214 |
| `glm-5.3` | GLM-5.3 |
| `glm-5.3-flash` | GLM-5.3-Flash |
| `glm-5.4` | GLM-5.4 |
| `gpt-6.2-sol` | GPT-6.2-Sol |
| `gpt-6.2-astra` | GPT-6.2-Astra |
| `gpt-6.3-astra` | GPT-6.3-Astra |

### commit 级评审署名（`Reviewed-by`，opt-in）

- **重写**：内容变更（amend 改树 / 冲突 rebase / fixup）使 `Reviewed-by` 失效，须重审；tree 不变（message-only / 无冲突 rebase）可保留。
- **正则**：`^Reviewed-by: (none|[A-Za-z][A-Za-z0-9]*:[a-z0-9][a-z0-9.-]*)$`；人类评审写 `none`，多人时具体人名以 PR 评论 / journal 为准。
- 时点、范围、互审独立性与 trailer 位置见 skill `review-protocol`「commit 级评审署名」；何时须停下见停点表「Commit 级互审」

## 验证命令（agent 自证完成的唯一方式；未跑通不得声称完成）

**生效时点**：工具链随 t1（根 Taskfile）与 t2（Go）落地——此前仓库仅含文档与 CI 骨架，纯文档改动（*.md）无需执行下表任何命令，确认编号 / 链接 / 词表自洽即可（ci:docs 立项前的轻量路径）；**t0 至 t1 之间的空档**（ci.yml 已入库、task 尚不存在）：本地无可跑命令，验证 = PR 上的 GitHub Actions 结果 + YAML 语法人工核对。

| 改动范围 | 必跑 |
| --- | --- |
| apps/api/**/*.go | `cd apps/api && go build ./... && go test ./... && golangci-lint run ./...` |
| apps/api 的 handler / DTO / ent schema | 追加 `task gen && task gen:check` |
| apps/web/**/*.{ts,vue} | `pnpm --filter @learnfolio/web lint && pnpm --filter @learnfolio/web typecheck` |
| lefthook.yml / scripts/hooks/** / scripts/lib/attribution.sh / .github/scripts/check-{attribution,pr-meta}.sh | `pnpm exec lefthook validate`；好 / 坏 trailer 双路径；`--no-verify` 后跑 CI 脚本验证补位 |
| 任何改动 | 提交前 `task ci`（CI 管线本地等价物，全绿才推） |

- 生成物报错时禁止改生成物：回源头（Go struct / ent schema）改，再 task gen
- 禁止跨 app import：apps/web 不引用 apps/api 的任何文件，唯一通道是生成的 schema.ts
- 新增 Node 依赖一律走 pnpm-workspace.yaml 的 catalog:，不在 app 的 package.json 写死版本
- 钩子改动必须实测：带合法 trailer 的提交成功；缺 trailer 的提交被 `commit-msg` 中止；
  `--no-verify` 绕过后的补位用 `EVENT=push BEFORE=<parent> AFTER=<head> bash .github/scripts/check-attribution.sh`
  本地复跑验证（与 CI 同脚本、同正则源）
- `check-pr-meta.sh` 改动用合成 `GITHUB_EVENT_PATH` 跑 good / missing 两路径（末行 trailer
  合法 / 缺失）；它只校验 PR 描述，不能用 push 区间测试替代

## Go 分层纪律

- 依赖单向：handler → service → repository；repository 是唯一碰 DB 的层
- internal/handler 放 HTTP 层与 request/response DTO（可带 huma 注解）
- internal/model 放领域/持久化实体：零 huma 注解，永不出现在 OpenAPI spec
- ent 生成代码入库（Phase 2 起）：apps/api/ent/ 提交，仅 ent/schema/ 是手写源（clone 即 build；查询必须对照生成的强类型 API 写）
- 预定目录 config/ store/ httpx/ telemetry/ 随首个代码出现，禁止提前建空目录
- 第二个 cmd/* 二进制出现当天，wire() 组装从 main.go 提入 internal/app/

## 契约与生成物

- 生成物不手改：apps/web/shared/api/schema.ts、ent 生成代码、apps/api/docs/openapi.yaml 一律改源头后重新生成
- 契约产物显式导入：schema.ts 位于 shared/api/（不进 shared/types、shared/utils 自动导入目录），引用一律 #shared/api/schema
- task gen 必须串行（Taskfile 用 cmds: 链式，不用并行执行的 deps:）；migrate:diff 独立任务（需 Docker），不进 gen:check
- openapi 子命令自带写盘（--output，内部临时文件成功后原子替换），禁止 stdout 重定向：shell 管道参与编码，Windows PowerShell 的 `>` 按字符串重编出 UTF-16，gen:check 字节一致性即毁
- 换行纪律：.gitattributes 锁 eol=lf——git 不读 .editorconfig，换行漂移会让 gen:check 永久红；生成物已标 linguist-generated
- SQL 安全（Phase 2 生效）：绕过 ORM 的 raw 查询必须占位符参数绑定；禁止 fmt.Sprintf / 拼接 / f-string 组装 SQL
- 错误响应统一 huma 内建 RFC 9457 problem+json（huma.Error*），不手搓错误信封

## 工具版本

- 生成器 CLI（ent codegen / atlas）用 go.mod 的 tool 指令锁定（Go 1.24+，Phase 2 首个工具落地时启用）；禁止 CI 中 go install ...@latest
- golangci-lint 版本单一源：Taskfile var；CI 与 task setup 共同消费同一数字（t2 的 CI 直接调 task setup:go；不进 go tool，避免污染 module graph；.golangci.yml 顶层 version 键兜底防 v1/v2 跨界）
- Node / pnpm 版本由 packageManager 字段与 .nvmrc 锁定
- lefthook / Prettier 版本由 `pnpm-workspace.yaml` 的 catalog 锁定；根 `package.json` 只写
  `catalog:`，`task check:catalog` 同时校验根与 apps / packages

### 本地钩子与 lefthook 配置纪律

- 本地钩子（t3 起，lefthook）：`task setup` 安装并启用 `.gitmessage`；`commit-msg` fail-closed
  校验 trailer（不代填；`--no-verify` 可绕过，由 CI 补位）；`pre-commit` 按后缀分流
  （Go `gofmt`、web `prettier`、shell `bash -n`）

- lefthook 配置纪律：修复类 job 必须 `stage_fixed: true`（否则格式化结果留在工作区、不进本次
  提交）；需要子目录 CWD 的 job 写 `root:`（如 `root: apps/api`），pre-commit **不得**写
  `root: "."`（会清空文件集、job 直接 skip，v2.2.2 实测）；`commit-msg` 的 `root: "."`
  只改 CWD，安全

## TODO 注释规范

| 标记 | 颜色 | 含义 |
| --- | --- | --- |
| NOE | 蓝 | 高级注释，标识一个块或重要注释（可在 TODO 中查看） |
| TEST | 紫 | 测试用块 |
| MARK | 橙 | 标记某一行（如设定的参数） |
| TODO | 黄 | 标准待办提示 |
| WARN | 琥珀黄 | 警告/风险，需注意但未必是缺陷 |
| BUG | 红 | 代码级 bug |
| FIXME | 红 | 功能级缺陷，需修复 |
| update | 绿 | 提示可能需要更新 |
| Tips | 灰蓝 | 小提示 |

注：颜色由 IDE 的 TODO 高亮插件（如 TODO Tree）渲染，配置随 .vscode 基线分发（已随 t5 入库，PR #20）；
语义为主、颜色为辅。进 main 的 BUG / FIXME 须关联 SPEC 编号或 issue 号。
注释写"为什么"；TODO 落码，不留在聊天记录。

## 作者键登记

| 作者键 | 成员（GitHub 用户名，仅备注，非绑定） | 登记日期 |
| --- | --- | --- |
| foamshadow | foamshadow | 2026-11-12 |
| DevLMax28 | DevLMax28 | 2026-11-14 |
| pray-cheems | pray-cheems | 2026-11-14 |
| codeever | codeever | 2026-11-14 |
| cn-baiqiang | cn-baiqiang | 2026-11-14 |

作者键用于 docs/learning/ 一级目录与 journal 文件名（见 docs/README.md）。

## 规范变更

- 本文件与 `.agents/skills/**`（流程规程真源）的改动走 PR + review；事故驱动变更在**事故当天或最近一次 PR 内**
  在 journal 记事故 + 落一条带判据的条款 + 关联 PR

- **沉淀三问**（试错 → 文档的落位判据）：① 是过程还是结论？过程（事故 / 讨论 / 复盘 / 执行差异）→
  journal（事故须关联 PR）；结论（选型 / 规则 / 策略）→ ADR；同一事件可两者都落、用 `related` 互链。
  ② 决策还是细节？决策 → ADR（含被否方案）；细节 → 本条或 guides。③ 第一个消费者是谁？
  无 → `proposals/` 孵化；有 → 随其 PR 一起到达
- **流程冻结线**：Phase 0 收口（v0.1.0）前允许规则快速迭代；此后规则进入基线，只走 ADR 取代链 + PR；
  历史默认不重写，message-only rewrite 按 ADR-0010 受控例外，内容仍不重写。
- 重决策推翻走 ADR 取代链（新 ADR 声明取代，不改旧文件）
- 本文件不自带版本号，版本语义由 tag 基线承担
