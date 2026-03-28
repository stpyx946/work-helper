---
name: weekly-report
description: 自动汇总 git log 和任务进度，生成结构化周报/月报
level: project
triggers:
  - "周报"
  - "月报"
  - "写周报"
  - "写月报"
  - "weekly report"
agent: writer
model: haiku
playwright: false
---

# 周报/月报自动生成

从 git 提交记录、本地任务文件等信息源自动汇总，基于模板生成结构化周报。

## 步骤

### Step 1: 读取周报模板

使用 Read 工具读取模板：`templates/feishu/weekly-report.md`

### Step 2: 确定时间范围

询问用户：
- **报告类型**：周报 / 月报
- **时间范围**：默认本周（周一到今天）/ 本月
- **覆盖的 git 仓库**：当前项目？多个项目？

读取配置 `config/work-helper.json` 中的 `git.repos` 获取仓库列表。

### Step 3: 收集 git 数据

对每个仓库执行：
```bash
git log --since="{{start_date}}" --until="{{end_date}}" --pretty=format:"%h|%s|%an|%ai" --no-merges
```

如有多仓库，合并所有提交记录。

### Step 4: 收集其他信息源

- 扫描本地 TODO.md / docs/tasks.md（如存在）
- 询问用户补充：
  - 本周有什么额外完成的工作？（非代码工作）
  - 下周计划？
  - 有什么风险或阻塞？

### Step 5: AI 生成周报

基于模板结构，Agent 将 git commits 分类整理：
- **本周完成**：将 commits 按模块/功能分组归纳（不是罗列每个 commit）
- **进行中**：从未合并的分支和 TODO 提取
- **下周计划**：基于用户输入 + 未完成任务推断
- **风险/阻塞**：用户提供 + AI 从 commit 模式中识别

### Step 6: 用户确认

展示生成的周报，确认内容是否准确。

### Step 7: 保存本地文件

```
output/weekly-report-{{date}}.md
```

### Step 8: 可选 - 发布到飞书

```bash
node scripts/feishu-create-doc.mjs \
  --user {{user}} \
  --title "{{team}} 周报 {{date_range}}" \
  --content-file "output/weekly-report-{{date}}.md"
```

### Step 9: 通知

```bash
node scripts/notify.mjs \
  --event skill_completed \
  --data '{"skill":"weekly-report","title":"周报 {{date_range}}"}'
```

### Step 10: 可选 - 关联项目看板

如用户要求在周报中引用项目看板：
- 使用 `insertBitableLink` 在周报末尾嵌入项目看板多维表格链接
- 或手动追加"项目进度"章节并附上看板 URL

## 输入

| 参数 | 必填 | 默认值 | 说明 |
|------|------|--------|------|
| type | 否 | weekly | weekly / monthly |
| since | 否 | 本周一 | 起始日期 |
| until | 否 | 今天 | 结束日期 |
| publish | 否 | false | 是否发布到飞书 |

## 输出

- `output/weekly-report-{date}.md` 本地周报文件
- 飞书文档链接（如选择发布）
- Webhook 通知
