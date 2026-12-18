---
id: ADR-0016
title: "将 Herdr 协作从评审协议拆为独立项目 skill"
status: accepted
date: 2026-12-17
author: foamshadow
tags: [se-arch, se-review, tool-herdr]
related: [ADR-0014, ADR-0011, SPEC-0003, docs/proposals/herdr-collaboration.md]
supersedes: ADR-0014
superseded-by: ""
---

# ADR-0016：将 Herdr 协作从评审协议拆为独立项目 skill

## 背景（Context）

人工评审和外部 Agent 评审共用快照、署名和评论协议。只有外部 Agent 路径需要管理
Herdr 终端、认领与回池。不同成员的运行时、供应商配置与思考强度参数各异，Herdr
检测到进程就绪时仍不能统一证明实际模型和思考强度。

## 决策（Decision）

仅取代 ADR-0014 D2 中的六项清单，增加第七项 `herdr-collaboration`。沿用 D2 的发现
和路径回退机制，以及其余条款。`review-protocol` 管评审协议，选择外部 Agent 后再读
`.agents/skills/herdr-collaboration/SKILL.md`，由后者管理旧席位和固定席位演练。
此次拆分不改变默认入口、授权、评审独立性或提案状态。

派发者按目标环境选择并核实 harness、模型与强度，执行清理并对结果负责。脚本处理位置、
认领、快照、并发交接及清理确认。脚本记录的确认只证明操作者作出声明。

## 被否方案（Alternatives）

| 方案 | 否决理由 | 翻转条件 |
| --- | --- | --- |
| 继续合并两套规程 | 人工评审也要加载工具配置、异常恢复和席位布局 | Herdr 操作缩减为单条稳定命令 |
| 脚本内置各运行时启动参数和屏幕解析 | CLI 选项、供应商和显示格式的变动可能造成误判 | 目标运行时提供稳定可核实的机器接口且有跨环境覆盖 |

## 后果（Consequences）

外部评审多一次按需读取。根索引和评审入口均指向新 skill，缺少自动发现时按路径读取。
变更派发工具时同步检查协作规程。模型或清理结果不可核实时停止，席位可能暂时不可用。
