# LearnFolio

一个由 5 人小队与 AI agent 协作建造、以自身开发与学习历程为内容的学习型全栈网站。

LearnFolio 是一个学习驱动的全栈工程实践项目：前端承载内容与展示，后端提供 API，
两端以 code-first 的 OpenAPI 契约连接。团队成员或 AI 从学习笔记、开发记录和选型决策中
提炼文章与里程碑，写入 `apps/web/content/`。网站只索引这些公开内容，首批素材来自
Phase 0 的工程实践。发布边界见 [ADR-0015](docs/adr/0015-public-content-curation.md)。
交付一个网站，同时锻造一支掌握全栈工程方法的团队。

## 技术栈

- 前端：Nuxt 4（Vue 3 + TypeScript）
- 后端：Go（huma v2 + ent）
- 仓库：pnpm workspace + Go module 混合 monorepo
- 基建：Docker Compose + Nginx，单 ECS 部署

## 状态

- Phase 0 已完成（v0.1.0）。见 [SPEC-0001](docs/specs/0001-phase-0-scaffold.md) 与[收口复盘](docs/journal/2026/2026-11-19-foamshadow-phase0-retrospective.md)。
  收口时 `main` 与 tag `v0.1.0` 指向 `03aeab5`，`dev` 保留在 `792f64f`，按约定不追平。
- Phase 1a 的[内容管线与站点基础壳规格（SPEC-0002）](docs/specs/0002-phase-1a-content-core.md)已就绪（`ready`）。Phase 1b 和 1c 仍在[规划中](docs/proposals/roadmap.md)。

文档地图见 [docs/README.md](docs/README.md)。

## 开发环境

Node 24.20.0 / pnpm 12.19.0 / Task 3.54.0 / Go 1.27.4；从 clone 到 `task ci` 的步骤见
[docs/guides/onboarding.md](docs/guides/onboarding.md)。

## 开发模型

迭代增量 + 每增量内微瀑布（spec → 实现 → 验收 → 复盘）+ SCM 变更控制（分支模型与 tag 基线）；
每 Phase 收口复盘，产出 journal 与学习笔记。阶段路线见
[docs/proposals/roadmap.md](docs/proposals/roadmap.md)（演进中的草稿，各 Phase 开工时逐段毕业为 spec）。

## License

[AGPL-3.0](LICENSE) · Copyright (C) 2026 FoamShadow
