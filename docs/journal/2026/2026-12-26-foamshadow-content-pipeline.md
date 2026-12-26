---
title: "SPEC-0002 t3：内容管线与首批内容"
date: 2026-12-26
author: foamshadow
tags: [lang-vue, se-review]
related: [SPEC-0002, SPEC-0004, ADR-0015, docs/proposals/task-lifecycle-gates.md]
---

# 内容管线与首批内容

## 启动记录

Feat-Base: b7990335a678a4e122b8a215f1df025809f793f9

从 #86 合入后的 dev 创建 `feat/spec-0002-t3-content-pipeline`，起点通过学习分支资格检查。
本工作树授权自动提交和推送，提交前告知，推送后报告。先做管线，文章由成员指定选题。
提交前由 Pi（Rainyun，DeepSeek V4.1 Flash 1214，max）互审，PR 由独立 Codex
会话（GPT-6.3-Astra，medium）评审。

## 发布边界与实测

文章标题和路径会随编辑而改变，单独分配 articleId 作为稳定标识。构建先按集合共用的
Zod 模型校验原始 YAML，防止 Markdown 推导的标题和摘要掩盖漏填。查重覆盖草稿，
随后将草稿路径从文章源排除。Node 24 使用内置 SQLite，无需新增安装脚本许可。
开发时切换发布状态需重启服务核对，草稿隔离只约束生产索引，仓库仍可见原文。

在 Web 目录用临时样例实测生产构建。2026-02-30、仅有标题的里程碑分别报出源文件；
公开样例与草稿同 ID 时构建列出两个冲突文件。解码 Base64、解压 gzip 后核对公开的
`__nuxt_content/articles/sql_dump.txt`。首次构建只写入公开文章和对应正文标记，
保留缓存将它转为草稿再构建，索引无文章插入语句，两个 ID 与两个正文标记均未出现。
临时文件已删除。独立回归用例通过 `node --test tests/content.test.mjs` 运行。

## 选题与索引

成员指定 Phase 0 项目文档配置。对照建仓日志、门禁执行差异和 v0.1.0 的文档地图与
验收矩阵，将目录分工与规格维护拆成两篇文章。发布时间与事件时间分开记录。
正式构建后解压两份公开索引，核对两篇正文、表格、稳定 ID 及四个里程碑的日期和版本。
本次只验证内容索引，页面查询及预渲染留给后续任务。
