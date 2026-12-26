---
title: "SPEC-0002 t1：默认布局与任务生命周期演练"
date: 2026-12-19
author: foamshadow
tags: [lang-vue, se-review]
related: [SPEC-0002, SPEC-0004, docs/proposals/task-lifecycle-gates.md]
---

# 默认布局与任务生命周期演练

## 启动记录

Feat-Base: f19dec38802d3316356b522085219be448ac6e6c

从已同步的 dev 创建 `feat/spec-0002-t1-ui-foundation` 后执行 `task feat:start`，
用同一起点通过 `task learn:eligible`。本次只开发参考实现，未创建学习批次。

## 布局边界与验证

默认布局持有导航数据，SiteNav 通过 props 接收链接，当前路由决定选中项。
布局只保留一个 main，通过默认插槽接收页面。首页在开发态保留入门指南使用的 API 地址，
生产态隐藏。首页插图的点阵通过 CSS Modules 消费语义边框色，避免在主题变化时单独维护配色。

接入 Nuxt UI 后，pnpm 拦下 vue-demi 的版本切换脚本。包内默认入口已经指向 Vue 3，
在 allowBuilds 中显式禁用该脚本。若升级 Vue 主版本或更换适配包，应重新检查默认入口。
Nuxt Fonts 引入的 devframe 和 ESLint 工具链共用的 @devframes/agentic 版本不匹配，
在原依赖范围内将两者锁定到 1.5.0，pnpm peers check 通过。

在生产构建首页检查 320、375、768、1180 像素宽度。四个入口依次指向
`/`、`/articles`、`/timeline`、`/about`，页脚可见，无水平溢出。
目标页面由 t4、t5 接通，t6 验证全站跳转。

## 控制点记录

- ① 启动确认已触发。每次提交前等待人类确认，获准提交后自动推送并报告。
  启动时选用 Herdr 私有 Claude Code（GLM-5.3-Flash，max）。
  12 月 26 日按作者要求改用 Pi（Rainyun，deepseek-v4.1-flash-1214，max）。
  Herdr 按完整模型键匹配，1017 无法代表 1214。在 AGENTS.md 追加新快照，保留旧键以兼容历史署名。
- ② 开发阶段未做 WIP 提交。依赖接入与布局实现可分开审查。
