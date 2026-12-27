---
id: SPEC-0002
title: "Phase 1a：内容管线与站点基础壳"
status: ready
author: foamshadow
date: 2026-12-14
tags: [lang-vue, content, se-arch]
source: "docs/proposals/roadmap.md（Phase 1 段落拆分与策划讨论，2026-12-13）"
related: [ADR-0001, ADR-0002, ADR-0015, SPEC-0001, docs/proposals/roadmap.md, docs/proposals/task-lifecycle-gates.md]
supersedes: ""
superseded-by: ""
---

# SPEC-0002：Phase 1a — 内容管线与站点基础壳

> **评审注记**：非作者核心成员 codeever 已批准本规格。2026-12-14 转为 `ready`，冻结编号、文件名与 `date`。
>
> **流程演练注记**：本 spec 的真实代码任务（`t1`–`t7`）将作为 `docs/proposals/task-lifecycle-gates.md` 首次全链演练的承载样本（任务启动申报三项配置、多提交代码分支过整理门 break 点审 staged tree、逐停点记账并产出复盘 journal）。该演练属协作流程治理，不占用本 spec 的产品验收条目。

## 背景与目标

Phase 0（`SPEC-0001`）以 `v0.1.0` 交付了 monorepo 工程化地基，其中 `apps/web` 仅为纯净的 Nuxt 4 空壳。按 `docs/proposals/roadmap.md`，Phase 1 的主题是「内容核心」，涵盖内容管线、站点体验、首个业务 API 契约消费与首次部署载体。

为遵守「一个 spec = 一个可独立验收的交付物、验收 ≤ 8 条」的常规粒度并保持知识点高度内聚，将 Phase 1 拆为三份独立交付物依次推进（后续两份编号于各自起草时按分配协议确定）：

1. **本 spec（Phase 1a）**：内容管线与站点基础壳（Nuxt 4 内容驱动前端工程）。
2. **后续 Phase 1b spec**：首个业务 Go API（`/api/v1/...`）与前后端契约完整消费闭环（`openapi.yaml → schema.ts → openapi-fetch`）。
3. **后续 Phase 1c spec**：本地生产态部署载体（双侧 Dockerfile、`infra/docker-compose.prod.yml`、Nginx 反代与部署文档；公网 ECS 发布留待基础设施就绪后执行）。

### 本 spec 的内聚学习目标与产品目标

- **学习目标**：Nuxt 4 布局与组件树、composables、Tailwind / `@nuxt/ui` + CSS Modules 样式分层、内置暗色模式与语义 token、`@nuxt/content` collections schema、Hybrid 预渲染（SSG）与 SEO。
- **产品目标**：交付一个结构清晰、支持暗色模式与预渲染 SEO 的 LearnFolio 内容站点基础壳，并用由 Phase 0 真实经历蒸馏出的首批文章与项目里程碑完成首次可读内容填充。
- **内容边界决策（显式策展）**：`docs/` 是内部工程真源（面向团队与 AI 审计，含大量施工流水账、PR 号与停点记录），直接面向外部读者会造成高噪音与语境错位。因此按 ADR-0015，**对外发布内容全部显式蒸馏与策展进 `apps/web/content/`**（包括文章与时间线数据），Web 侧不直接读取仓库根 `docs/`，`docs/learning/` 更严禁直通网站。

### 明确不在本 spec 范围内（Out of Scope）

- 后端 Go 业务接口与 `openapi-typescript` / `openapi-fetch` 契约消费链（归 Phase 1b）。
- 生产 Dockerfile、Nginx 配置与部署脚本（归 Phase 1c）。
- 全站搜索、评论、点赞/浏览量、RSS/sitemap、数据库与 ent（归 Phase 2）。
- 跨目录自动扫描 `docs/` 的构建期索引脚本（按 ADR-0015 以 `apps/web/content/` 显式策展替代）。

## 设计考量

- **数据流**：
  - 工程侧素材（`docs/journal/`、`docs/adr/`、`docs/learning/`）→ 人工或 AI 显式蒸馏与策展 → `apps/web/content/`（`articles/*.md` 与 `timeline/*.yml`）→ `@nuxt/content` 构建期按 `apps/web/content.config.ts` schema 校验并建立内容索引 → 页面与 composables 查询渲染 → Nitro Hybrid 构建（内容路由 `prerender: true` 产出预渲染静态 HTML 与 payload，同时保留 Nitro 运行时）。
- **模块边界**：
  - **工具链边界**：本 spec 改动严格限定在 `apps/web/**`、根 `pnpm-workspace.yaml`（依赖 `catalog:` 与 `allowBuilds`）、根 `pnpm-lock.yaml` 及相关文档，**不触碰 `apps/api/**`**，不引入跨 app import。
  - **样式分层边界**：`@nuxt/ui`（内置 Tailwind CSS 与 `@nuxtjs/color-mode`）负责基础设计系统、原子布局类与标准交互组件；CSS Modules（`*.module.css`）负责局部定制样式与复杂排版样式。**硬约束**：CSS Modules 中禁止硬编码明暗色值，必须统一消费 `@nuxt/ui` 提供的语义 CSS 变量（或配 `.dark` 语义覆盖），确保暗色切换时自写样式与组件库色系一致且无首屏闪烁（FOUC）。
  - **内容边界**：`apps/web/content/` 是站点渲染的唯一内容输入目录；分为 `articles`（Markdown 正文集合）与 `timeline`（结构化里程碑集合）两类，均受 schema 校验约束。每篇蒸馏内容可在 frontmatter 中用可选字段 `source` 记录原始 `docs/...` 路径以便溯源，但不建立构建期跨目录读取依赖。
- **依赖方向**：
  - `apps/web/app/pages/**` → `apps/web/app/components/**`、`apps/web/app/composables/**` → `@nuxt/content` 查询接口（单向）；
  - `apps/web/app/layouts/default.vue` 与 `apps/web/app/error.vue` 仅依赖通用 UI 组件与主题切换组件，不反向依赖业务页面；
  - 所有新增 npm 依赖一律登记于根 `pnpm-workspace.yaml` 的 `catalog:`，`apps/web/package.json` 仅写 `"catalog:"`；涉及 native build 脚本的依赖（如 `@nuxt/content` 底层 SQLite 适配器若需构建脚本）须在 `pnpm-workspace.yaml` 的 `allowBuilds` 显式声明并记录理由；每个引入新依赖的任务 PR 须按 `ADR-0002` 在 PR 描述中声明许可证。

## 任务分解

每个 tM 对应一个从 dev 切出的 `feat/spec-0002-tM-<短名>` 和一个独立 PR。按表序推进，后续任务复用已合入成果。成员可按 tM 选择练习范围，学习分支是否开放依届时生效的仓库规则。

### Agent 学习指导

Agent 在实施或复盘时结合实际代码，沿输入、状态变化和输出讲解表中重点。遇到疑难，说明现象、定位依据、设计取舍与副作用。按成员已有经验调整深度，成员自愿提问或反馈。讲解不要求答题、复述、提交学习成果或等待回复，不增加产品验收和合并停点。

| 任务与短名 | 独立交付与验证 | Agent 讲解重点 | 验收 |
| --- | --- | --- | --- |
| t1 `ui-foundation` | 接入 Nuxt UI 与 Tailwind，挂载默认布局、顶栏、导航、页脚，展示 CSS Modules 语义变量。用首页验证布局，目标页随各任务接通 | 组件树、props、插槽、CSS 作用域与样式分工 | A1 |
| t2 `theme-error` | 实现三态主题、偏好保持和全局错误页，在现有首页和未知路由验证 | 全局与局部状态、首屏绘制、主题闪烁、HTTP 状态码 | A2 |
| t3 `content-pipeline` | 接入 Nuxt Content，建立双集合与发布规则，交付真实文章、里程碑和内容 README。用有效及错误样例验证索引，无需详情页 | 静态类型与运行时校验、稳定标识、数据真源与派生索引 | A3、A4 |
| t4 `content-pages` | 交付首页、时间线、关于页和复用组件，核对排序与空状态 | 集合查询、数据转换、列表 key、组件职责 | A5 展示页 |
| t5 `article-list` | 实现文章列表和标签筛选 composable，验证切换、清空筛选及无匹配结果 | 响应式依赖、原始状态与派生状态、computed 与 watch 的取舍 | A5 列表 |
| t6 `article-detail` | 实现动态详情、Markdown、高亮、目录联动与返回导航，接通全部入口，验证直达、站内跳转和异常路径 | 路由驱动的异步数据、DOM 可用时机、监听与清理 | A5 详情与联通 |
| t7 `prerender-seo` | 配置 Hybrid 与 SEO，对照已发布路径核验产物，复查主题、全链 CI 与环境前置 | SSR、SSG、Hydration、HTML 与 payload、构建期与请求期 | A6、A7 |

各 PR 按改动范围自证。引入依赖时同 PR 声明许可证、记录新增构建脚本许可理由，环境前置变化时同步更新 `docs/guides/onboarding.md`。

## 验收标准

<!-- 条目 A1、A2…：只追加、不重排、不复用；废弃划掉留槽。引用格式：SPEC-0002-A3 -->

- [x] A1 **UI、布局与样式基座**：t1 在首页核对默认布局的页脚以及首页、文章、时间线、关于四个导航入口的链接地址。目标页随 t4、t5 接通，t6 按 A5 验证全站跳转。`@nuxt/ui`（含 Tailwind CSS）与 CSS Modules 在 `apps/web` 中可用；所有新增依赖均经根 `pnpm-workspace.yaml` 的 `catalog:` 锁定（`task check:catalog` 通过），对应 PR 已声明依赖许可证；存在消费 `@nuxt/ui` 语义 CSS 变量的 CSS Modules 示例且不硬编码明暗色值。
- [x] A2 **暗色主题与错误兜底**：`layouts/default.vue` 提供三态暗色切换（`system` / `light` / `dark`，基于 `@nuxt/ui` 内置 `@nuxtjs/color-mode`，刷新页面无明暗闪烁 FOUC）；暗色与浅色模式下核心区域与 CSS Modules 样式对比度正常、无视觉割裂；访问不存在的路由渲染全局 `error.vue`（含明确 404 状态与返回首页入口）。
- [x] A3 **`@nuxt/content` 双集合内容管线与边界守卫**：`apps/web/content.config.ts` 定义 `articles` 与 `timeline` 两个集合并启用强 schema 校验（`articles` 至少校验独立于路径和标题且唯一的 `articleId`、`title`、`description`、`date`、`tags`、`draft`，可选 `source`；`timeline` 至少校验 `title`、`date`、`phase`、`summary`，可选 `link`）；逐文件校验必填字段与日期格式，构建时对整个文章集合检查 `articleId` 唯一性。校验失败须定位源文件，重复时列出冲突文件。生成生产索引前排除 `draft: true`，用带唯一正文标记的临时草稿验证公开索引中查不到该条目和标记。错误样例和测试草稿在验证后清理；Web 侧内容查询仅读取 `apps/web/content/`，不跨目录读取仓库根 `docs/`（`docs/learning/` 零直通）。
- [x] A4 **首批真实蒸馏内容与策展里程碑**：`apps/web/content/articles/` 至少包含 2 篇由 Phase 0 真实工程经历蒸馏而成的可读中文文章（非占位符文本，无未解释的内部 PR/SHA 流水账）；`apps/web/content/timeline/` 包含覆盖立项至 Phase 0 收口（`v0.1.0`）的关键里程碑条目；`apps/web/content/README.md` 写明目录约定、frontmatter 字段与蒸馏口径。
- [x] A5 **核心页面与交互闭环**（各任务单独核验对应部分，t6 汇总勾选）
  - **展示页（t4）**：`/` 展示站点定位、最新已发布文章和里程碑入口，`/timeline` 按日期倒序展示里程碑并处理空集合，`/about` 介绍项目与技术栈。
  - **列表（t5）**：`/articles` 仅展示已发布文章，独立 composable 支持按标签筛选及重置，无匹配时显示空状态。
  - **详情与联通（t6）**：`/articles/[slug]` 渲染 Markdown 与高亮代码，目录支持点击跳转和滚动高亮，无章节时隐藏。可返回列表，五类页面入口连通。直接请求草稿或不存在的文章返回 HTTP 404。
- [ ] A6 **Hybrid 预渲染（SSG）与 SEO**：`apps/web/nuxt.config.ts` 通过 `routeRules` 对 `/`、`/articles`、`/articles/**`、`/timeline`、`/about` 配置 `prerender: true` 且保持默认 Nitro 服务器构建输出（非纯静态锁定，便于后续 Phase 演进）；`pnpm --filter @learnfolio/web build` 生成静态 HTML。逐一核对四个固定页面和每条已发布文章路径，确认草稿无页面且公开产物（含 payload）不含草稿正文标记。启动生产预览复查深链、404 与主题刷新；站点与文章详情页均通过标题模板和 `useSeoMeta` 输出页面标题、`meta[name="description"]` 与基础 Open Graph（`og:title`、`og:description`、`og:type`）标签。
- [ ] A7 **全链验证与边界守卫**：本地与 CI 均通过 `task check:catalog`、`pnpm --filter @learnfolio/web lint`、`format:check`、`typecheck`、`build` 及根 `task ci`；全程零改动 `apps/api/**`、无跨 app import；`docs/guides/onboarding.md` 经核对确认是否需要补充环境前置（如无需更新则在最终 PR 写回自查中注明理由）。

## 变更记录

- 2026-12-13 初稿起草（`status: draft`）：按 Phase 1 拆分为三份小 spec 的决策起草 Phase 1a，确立 Hybrid 渲染、Tailwind + `@nuxt/ui` + CSS Modules、内置暗色模式、全量 `apps/web/content/` 显式策展方案及 `t1`–`t4` 任务分解，并注明作为 `docs/proposals/task-lifecycle-gates.md` 首次全链演练载体。
- 2026-12-14 按 ADR-0015 明确人工或 AI 蒸馏边界，原四项任务细分为七个独立 feat，补充自愿反馈的讲解指导、内容反例与构建产物验证。
- 2026-12-14 复核后明确导航分阶段验收、文章标识集合级检查与生产索引的草稿隔离。
- 2026-12-14 经非作者核心成员 codeever 批准，状态从 `draft` 转为 `ready`。任务范围与验收标准不变。
- 2026-12-26 t1（PR #85）完成 A1。Nuxt UI 与 Tailwind CSS 经 catalog 锁定，PR 已列两项 MIT 许可证。生产首页四档宽度核对四个入口地址、页脚与唯一 main，CSS Modules 点阵随语义边框色变化。开发态未匹配路由提示保留至 t4、t5 接通页面。完整跳转验收留在 A5，状态保持 `ready`。
- 2026-12-26 t2（PR #86）完成 A2。Chromium 生产预览验证跟随系统、手动明暗切换与刷新保持，核对首页文字和 CSS Modules 点阵。延迟脚本加载后，主内容出现起的逐帧样本未见明暗闪烁。未知路由直达返回 HTTP 404，站内导航显示错误页，禁用脚本也能返回首页。预渲染后的复查留在 A6。
- 2026-12-26 t3（PR #87）完成 A3、A4。生产构建用非法日期、缺字段和重复 ID 验证报错路径，重复时列出冲突双方。保留缓存将公开样例转为草稿，解压重建的公开索引后确认两条草稿的 ID 和正文标记均不存在。清除样例后核对两篇 Phase 0 文档实践文章的正文、表格和四条里程碑，发布约定见 `apps/web/content/README.md`。页面及预渲染验证留在 A5、A6。
- 2026-12-27 t4（PR #88）核验 A5 展示页。Chromium 生产预览在 360px 和 1280px 的明暗主题下从首页进入时间线再到关于页。首页两篇同日文章按 articleId 倒序，四条里程碑按日期倒序。独立空集合构建验证首页与时间线的空状态。A5 留待 t6 汇总勾选。
- 2026-12-27 t5（PR #89）核验 A5 列表。独立预渲染样例中，首页取三篇，列表展示全部四篇已发布文章，草稿及其独有标签均未出现。空集合显示暂无文章。Chromium 生产预览在 360px 和 1280px 的明暗主题下验证标签交集、逐项取消、无匹配提示、重置和键盘操作。详情与全站联通留待 t6，A5 保持未勾选。
- 2026-12-28 t6（PR #91）汇总完成 A5。Chromium 生产预览在 360px、1280px 明暗主题下走通首页、时间线、关于、列表与详情，复查排序、组合筛选、零结果、重置和返回列表。六档宽度验证目录点击与滚动高亮。隔离样例覆盖重复标题、无章节、代码高亮、长短目录和空集合。直接请求草稿与不存在的文章均返回 HTTP 404，站内访问草稿显示错误页。A6、A7 留待 t7，状态保持 `ready`。
