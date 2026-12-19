---
title: "学习分支逐人回收"
author: foamshadow
date: 2026-12-18
status: draft
tags: [se-review, tool-git]
related: [SPEC-0004, docs/proposals/learn-branch-workflow.md]
---

# 学习分支逐人回收

给参考任务负责人和批次维护者。SPEC-0004 t3 合入 dev 后才允许以新启动的 feat 开批。
本地 `task test:learn` 使用临时 Git 仓库、裸远端和模拟 gh，无需真实批次。

## 先确定学习起点

1. 参考任务负责人取得启动确认后，fetch 并从最新 dev 建 feat 工作树，首次提交前在该树执行
   `task feat:start`。将输出的 `Feat-Base: <40 位小写 SHA>` 保留在启动记录中。命令在本机
   Git 公共目录的 `learn-starts/<分支短名>` 独占创建记录，同仓工作树共享，其他克隆不会同步。
   同名旧记录或缺记录时核对启动证据，不覆盖、不按当前分支反推。
2. 用 `task feat:base` 读取原值，复制到产品 PR 署名之前。创建和同步 PR 后运行
   `task feat:base -- 20`（替换为产品 PR 号）核对声明与本机记录。CI 只核对声明格式、
   dev 第一父位置和来源祖先关系，无法证明历史上首次切分支的时刻。
3. 开批前从登记来源取原值 S。完整克隆执行 `git fetch origin dev` 和
   `task learn:eligible -- <S>`。脚本在 dev 第一父链定位唯一的
   `合并 spec-0004-t3 learn-pilot-rules：… (#编号)` 双亲合并，S 须位于该节点或其后。
   缺失、重复或不一致则暂停开批。回收与聚合合并按远端 dev 再检查。rebase 不会改变资格。
4. 各自取得分支和授权确认后，聚合分支和每位成员分支都直接从 S 创建，晚加入成员也一样。
   不同步后续 dev 或参考实现。首轮真实演练选规则生效后启动、已经合入 dev 的任务，
   第二批沿用同一个 S。任务归属与作者键见 AGENTS.md。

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
   尚无产品 PR 时写 `"pr": null` 并在 reference 内填写 `start`（已确认启动记录的位置）
   和 `startBase`（记录中的完整 SHA，须与 `base` 一致）。
   PR 建立后保留原记录、补编号并核对起点。后续批次沿用原起点，批次号递增且不复用。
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
   不再接受新成员。只有聚合 PR 进入合并入口。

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

封批后按[聚合预检规程](merge.md#学习批次聚合预检)核对登记与拟合并树。异常按[落地恢复规程](merge.md#学习批次落地异常)处理。
