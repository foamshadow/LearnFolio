<!--
标题速查（提交前删掉本段注释；六类合并变体 + docs squash + 学习成员 draft；短名段用空格，不是分支名里的连字符）：
- 合并 spec-0001-t1 短名：一句话              （feat/* → dev）
- 合并 fix 短名：一句话                        （fix/* → dev）
- 合并 hotfix 短名：一句话（发布 vX.Y.Z）        （hotfix/* → main）
- 合并 hotfix 短名：backport 自 vX.Y.Z         （backport/* → dev）
- 合并 Phase N 收口：vX.Y.Z                    （dev → main）
- 评审 learn spec-0002-t1-batch-1-devlmax28：一句话（成员 draft → 同批聚合）
- 合并 learn spec-0002-t1-batch-1：一句话（聚合 → dev）
- docs: 一句话                                 （docs/* → dev，squash）
-->

<!--
自检（提交前删掉本段注释）：
- 标题 = 落地主题；docs 单意图（提交数不限，ADR-0010）；描述只含最终变更，无评审记录/试错
- 状态评论带角色行（BLOCKED/PASS: Reviewer；REVIEW-FIX: Author）；提交前互审的 commit 写 Reviewed-by；描述不写评审状态行（含 Reviewed-by）
- 描述末行是 Assisted-by trailer，其后无内容；PASS 评论含 target / body-sha256 / Reviewer
- docs 用 PASS 快照合并；code 走 --no-ff；不要手改 merge message
-->

<!-- SPEC-0004：feat 将 task feat:base 输出的完整独立行复制到署名前，后续同步保留原值。
Feat-Base: <40 位小写 SHA>
学习成员保持 draft，成员与聚合均须写独立行 Learn-Issue: #<编号>。
聚合另按 docs/guides/merge.md 写 Learn-Seal 和每位收录者的 Learn-Member。删除本注释。 -->

## 变更

<!-- 做了什么、为什么；关联 SPEC 任务号 / ADR 编号 -->

## 验证

<!-- 跑了哪些命令、结果如何；纯文档改动写"编号 / 链接 / 词表自洽即可" -->

## 新增依赖

<!-- 新增 Go module / npm 包必须列许可证；无则写"无"（ADR-0002） -->

## 检查单

- [ ] 每个提交都带 `Assisted-by` trailer（agent 参与时；纯人类提交写 `none`）
- [ ] 合入内容使用 conventional commits（scope：web / api / infra / ci / docs / deps）
- [ ] 改动与 SPEC / ADR 对齐，验收条目如实勾选

### 写回自查（清单 1，随窗口维护、PASS 前完整；合并请求停点只核验——ADR-0013）

- [ ] SPEC 窗口闭合：变更记录 / 验收勾选 / 实测结果齐（不涉及 SPEC 则勾并注"不涉及"）
- [ ] 复述面：本 PR 改变的事实/规则已 grep AGENTS + guides + `.agents/skills`——更新或注"无需更新"（一句话理由）
- [ ] 登记面：新 ADR → README 决策线行；新词表值 → 词表行；触及 proposal → 演进记录（无则注"无"）
- [ ] journal 封账：边界 = 最后一次 push；无 journal → 注理由
- [ ] 终态就位：触及的状态字段已增量维护至差一步终态（无状态字段则勾并注"无"）

<!-- 将下一行占位替换为实际值，并保留在正文末尾（squash 后进入提交正文）；纯人类 PR 写 none -->
Assisted-by: <harness>:<model>
