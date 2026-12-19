---
title: "学习分支逐人回收"
author: foamshadow
date: 2026-12-18
status: draft
tags: [se-review, tool-git]
related: [SPEC-0004, docs/proposals/learn-branch-workflow.md]
---

# 学习分支逐人回收

给批次维护者。SPEC-0004 t1 只交付回收工具和隔离验证。真实批次须等 t2 合并保护验证通过、
t3 规则生效后再启动。现在从项目根运行 `task test:learn` 即可在临时 Git 仓库试跑，测试用
本地裸仓库替代 origin，用模拟 gh 返回 PR、评论和登记，无需登录。

## 为什么只带入一篇笔记

假设聚合分支当前位于 P，成员最终通过评审的提交为 T，回收产生 C。

```text
学习起点 S ─── P ─── C     第一父差异 P..C 只有新增的笔记
          ╲         ╱
           实现 ── T       第二父保留成员实现和试错历史
```

在临时分离工作树执行 `git merge --no-ff --no-commit -s ours T`，先保留 P 的树并挂接 T，
再从 T 恢复指定笔记并提交。脚本核对双亲、唯一新增路径、普通文件模式与 blob 一致后才快进
本地聚合指针。T 的产品文件不会覆盖 P，删除成员分支后仍能沿 C 的第二父读取。
整个提交链对有仓库访问权的人可见，首次推送前须核对公开范围。

## 批次登记契约

一个任务一批一个登记 issue，维护者串行编辑。正文直接写 JSON，示例中的重复数字须替换为
真实完整 SHA。维护者确认 issue 来源、开批资格和参考历史。脚本不会自行修改登记或关闭 PR。

```json
{
  "task": "spec-0002-t1",
  "batch": 1,
  "state": "open",
  "maintainer": "foamshadow",
  "base": "1111111111111111111111111111111111111111",
  "reference": {
    "branch": "feat/spec-0002-t1-ui",
    "pr": 20,
    "opening": "2222222222222222222222222222222222222222",
    "previous": []
  },
  "members": [
    {
      "author": "DevLMax28",
      "branch": "learn/spec-0002-t1-batch-1-devlmax28",
      "note": "docs/learning/DevLMax28/spec-0002-t1-batch-1.md",
      "state": "reviewed",
      "pr": 31,
      "head": "3333333333333333333333333333333333333333"
    }
  ]
}
```

1. `base` 取参考任务启动时的 dev SHA。产品 PR 正文须有独立行 `Feat-Base: <SHA>`。
   尚无产品 PR 时写 `"pr": null` 并在 reference 内填写 `start`（已确认启动记录的位置）。
   PR 建立后补编号并核对起点。后续批次沿用原起点，批次号递增且不复用。
2. `opening` 记开批时参考分支 tip，尚未公开写 `"unpublished"`。公开分支改写或未合入即删除前，
   将旧 tip 保留在远端可恢复分支，所有关联批次的 `previous` 追加
   `{"tip":"<旧完整 SHA>","ref":"backup/feat-ui-before-rewrite"}`，确认可从干净克隆取回。
   脚本核对远端引用和登记值，并检查开批 tip 的延续性。未被记录且从未观测到的中间历史无法从当前 Git 图推断。
   引用保留至所有关联批次均已核验落地或关闭。
3. 成员初始为 `joined`，填写作者键、分支、笔记路径。作者短名取键的 ASCII 小写，目录保留原大小写。
   未回收者可改为 `withdrawn` 并记录 `reason`。全部退出时关闭登记，保留批次号。
4. 成员从 S 独立实现，提交同仓库 draft PR 到 `learn/spec-0002-t1-batch-1`，
   标题如 `评审 learn spec-0002-t1-batch-1-devlmax28：完成布局`，正文在署名前独立写
   `Learn-Issue: #9`（替换为登记 issue 号）。按 [评审协议](review.md) 审查全部实现、
   验证证据、笔记及公开历史。维护者将通过的 PR 编号和已审 head 写入登记，改为 `reviewed`。
   最新正式评审须为已登记 Agent 的 PASS，匹配 head 和标题、换行、正文的 SHA-256。
   阻塞、换 SHA 或改标题与描述均须重审。
5. 逐人执行下节操作。未退出者全部为 `collected` 后才能封批，登记状态改为 `sealed`，
   不再接受新成员。聚合合并由 t2、t3 处理，禁止直接把成员 PR 合入。

## 执行与核验

维护者在干净、非浅克隆的聚合工作树里使用可信的工具版本，确保 gh 默认仓库与 origin
的拉取和推送仓库相同。聚合与成员分支都应已发布。历史起点可能没有脚本，使用当前 dev
工作树中的绝对路径。命令会创建提交，带 `--push` 时还会发布，先按 AGENTS.md 过相应停点。

```bash
tool=/path/to/LearnFolio/scripts/learn-finalize.sh
"$tool" 31
git show -s --format='%H %P' HEAD
git diff --name-status HEAD^1 HEAD
"$tool" 31 --push
```

- 默认只在本地收录。第二条脚本调用复核同一提交并普通推送。也可以直接带 `--push`。
  推送前重新读取 PR、登记和远端引用。GitHub 与 Git 之间没有跨系统事务，维护者需串行操作，
  冻结 PR 与登记直至核验结束。命令失败时不要强推。
- 仅在输出 `published: true` 后，将返回的 `commit` 写入该成员条目，状态改为 `collected`。
  核对远端聚合可达已审 SHA，随后方可关闭成员 PR 和清理其分支。不要等下一人完成才补登记。
- 网络中断或推送后漏记时，先重跑同一编号。远端已存在的收录节点会返回原回执，无需新提交。
  若本地落后，检查远端第一父链后快进同步。遇其他成员尚未补记，先处理该成员。
  校验失败时检查工作树和远端 tip，特别注意远端已成功但本地更新失败的情况。
- 发现已收录成员换 SHA 时停止。先为旧聚合 tip 保留远端备份，在隔离工作树从 S 重建，
  逐一检查其余已审 SHA 的祖先关系与笔记内容。替换远端历史需另获授权，更新登记并重新
  评审聚合快照。工具不自动重写历史或清理备份。

封批后按[聚合预检规程](merge.md#学习批次聚合预检)核对登记与拟合并树。异常按[落地恢复规程](merge.md#学习批次落地异常)处理。t3 前试点保持关闭。
