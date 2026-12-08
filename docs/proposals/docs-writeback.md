---
title: "docs 写回触发与收口清单：事件矩阵与预先性记录"
author: foamshadow
date: 2026-11-22
status: adopted
tags: [se-arch, se-review, tool-git]
related: [ADR-0006, ADR-0011, docs/proposals/task-lifecycle-gates.md]
adopted-as: "ADR-0013（事件边界/二值判定/预先性记录/journal 写回与审查记账）+ AGENTS「文档写回」索引条款与 .agents/skills/docs-writeback/SKILL.md（清单 1/2、learning 例外、时点锚、终态就位；操作细则 2026-12-08 随分层首批迁 skill，见演进记录）+ AGENTS 历史美观总纲与面板注记（毕业批对拍新增，见演进记录）+ journal _template.md 审查记录表 + PR 描述模板自查区 + README 决策线行 + git-workflow / doc-system 同步"
---

# docs 写回触发与收口清单（proposal）

> **已毕业**（2026-11-22）：决策级落 **ADR-0013**（journal 写回与审查记账：
> 事件边界、二值判定、预先性记录），操作级细则落 **AGENTS「文档写回」索引
> 条款 + `.agents/skills/docs-writeback/SKILL.md`**（清单 1/2、learning 成员
> 自主例外、时点锚、终态就位；2026-12-08 随 AGENTS 分层首批迁入 skill）；
> 配套落点 = journal `_template.md` 审查记录表 + PR 描述模板自查区 + README
> 决策线行。**真源以 ADR-0013、AGENTS 与该 skill 为准**，本文件不再维护。

## 演进记录

- 2026-11-22 起草：Phase 1 spec 暂停期第三个 proposal，起因 = ci-gate C4
  漂移（PR #62 补修）暴露的"文档与事实不对应、文档之间不对应"问题。设计
  要点：事件×文档写回矩阵、合并请求五项清单、预先性记录原则、learning 成员
  自主例外、二值判定（无尾随通道）、journal 规则分组转正（本 proposal 带
  四条，其余留 task-lifecycle-gates 毕业批）。设计决策全程与作者对拍完成
  （二值判定取代尾随通道、learning 判据否决、清单 7→5 精简）。
- 2026-11-22 round 1 评审修正（PR #63，Pi:glm-5.3 BLOCKED 3B+4N）：B1 矩阵
  行轴错位修正——改按 tlg 实际流程编号（③整理门/⑥push/⑦PR 创建/⑧pr-review/
  ⑨合并请求），"②③ 开发/事故"拆行（事故独立成全局行），删"⑨ 合并落地"伪
  行（tlg ⑩ 收尾明文非停点），§1"10 停点"改"10 步流程（停点表不与步骤一一
  对应）"；B2 ⑨ 行边界外写回删除——SPEC 回填与 journal PR 号记账行改窗口内
  落账（AGENTS 窗口条款现行口径），⑨ 为纯核验行；B3 清单 1 时点修正——
  自查区随窗口增量维护至 PASS 前完整，合并请求只核验不写入（PASS 后描述
  冻结），缺口走"补提交 → 重新 PASS → 再授权"回环。非阻塞：N1 ADR-0003
  止血措辞改"deprecated + 锚点分级注记"（毕业指针化保留给 merge-integrity
  先例）；N2 双落点分流水（决策级进 ADR：二值判定/预先性记录/journal 写回；
  操作级进 AGENTS：清单/learning 例外/时点锚）；N3 ⑨ 行格语义歧义随"纯核验
  行"改法消解；N4 learning 例外落 AGENTS 时显式声明澄清现行"事故驱动笔记"
  描述语（§9 已落）。
- 2026-11-22 round 2 PASS（PR #63，Pi:glm-5.3 缩范围复审，target c347f5c）：
  B1–B3 全闭、N1/N2/N4 落实、N3 随 B2 消解。毕业批（同 PR）：正文指针化 +
  ADR-0013 + AGENTS 条款 + journal 模板 + PR 模板自查区 + README 决策线行
  + git-workflow / doc-system 维护触发器同步 + #60 遗留注记。
- 2026-11-22 毕业批登记（PR #64，清单 1 第 3 项自我适用）：落点在 round 2
  条目八项之外**对拍新增两处**（作者点名随毕业批到达，非 §9 原列）——AGENTS
  提交纪律节首「历史美观总纲」（操作级：四子点各挂现行条款锚〔提交粒度
  ADR-0007 / 三层历史读法 / 整理门 fixup / 分支清理〕，总纲句为既有规则
  优先级的显式化，"首要目标"系作者拍板的排序声明，不新立决策故不占 ADR）；
  AGENTS 协作闭环区「任务状态面板」注记（仓库外工具处置约定，与 Issues
  可选执行追踪层同位，操作级）。
- 2026-12-08 随 AGENTS 分层首批（PR #71）：根文件「文档写回」节操作细则迁入
  `.agents/skills/docs-writeback/SKILL.md`（根文件留「流程规程索引」硬约束与
  指针），本篇 adopted-as 与正文指针同步更新——清单 1 第 3 项的自我适用
  （PR #71 r1 B1 补记）。
