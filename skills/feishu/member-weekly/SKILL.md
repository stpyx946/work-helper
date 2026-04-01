---
name: member-weekly
description: 成员周报 - 从 Bitable 读取成员周报数据并生成汇总报告
level: project
triggers:
  - "成员周报"
  - "个人周报"
  - "周报汇总"
  - "weekly report"
agent: writer
model: haiku
playwright: false
---

# 成员周报生成

从 3D 模型工站 Bitable 读取成员周报数据，基于模板生成结构化汇总报告。

## Bitable 信息

- **Bitable 名称**：成员周报
- **Bitable App ID**：从 `config/work-helper.json` 的 `bitable.memberWeekly.appId` 读取
- **数据表名称**：成员周报

### Bitable 字段

| 字段名 | 类型 | 说明 |
|--------|------|------|
| 成员名称 | text | 成员姓名 |
| 周次 | text | 周期编号，格式如 "2026-W13" |
| 本周任务 | text | 多行文本，描述本周完成的工作 |
| 下周计划 | text | 描述下周工作计划 |
| 状态 | single_select | 已提交 / 待审核 / 已通过 |

## 步骤

### Step 1: 读取模板

使用 Read 工具读取模板：`templates/feishu/member-weekly.md`

### Step 2: 用户输入

询问用户：
- **成员名称**：要从 Bitable 读取哪位成员的周报
- **周次**：要查看哪一周的数据（如 "2026-W13"）

### Step 3: 读取 Bitable 数据

使用 Playwright 脚本读取 Bitable 数据：
```bash
node scripts/feishu-bitable-read.mjs \
  --appId "{{appId}}" \
  --tableName "成员周报" \
  --filter "成员名称={{memberName}},周次={{weekNumber}}"
```

### Step 4: 验证数据

检查 Bitable 返回的数据：
- 确认找到对应成员的周报记录
- 如状态为 "待审核"，提示用户
- 如未找到记录，提示用户确认成员名称和周次是否正确

### Step 5: 渲染模板

将 Bitable 读取的数据填充到模板：
- `{{memberName}}` <- 成员名称
- `{{weekNumber}}` <- 周次
- `{{tasks}}` <- 本周任务
- `{{nextWeekPlan}}` <- 下周计划
- `{{status}}` <- 当前状态
- `{{date}}` <- 生成日期

### Step 6: 保存文件

使用 Write 工具保存到 `output/member-weekly-{{memberName}}-{{weekNumber}}.md`

### Step 7: 可选 - 发布到飞书

如用户要求发布到飞书（需已配置 Playwright）：
```bash
node scripts/feishu-create-doc.mjs \
  --user {{user}} \
  --title "{{memberName}} 周报 {{weekNumber}}" \
  --content-file "output/member-weekly-{{memberName}}-{{weekNumber}}.md"
```

### Step 8: 通知

```bash
node scripts/notify.mjs \
  --event skill_completed \
  --data '{"skill":"member-weekly","member":"{{memberName}}","week":"{{weekNumber}}"}'
```

## 输入

| 参数 | 必填 | 默认值 | 说明 |
|------|------|--------|------|
| memberName | 是 | - | 成员姓名 |
| weekNumber | 是 | - | 周次，如 "2026-W13" |
| publish | 否 | false | 是否发布到飞书 |

## 输出

- `output/member-weekly-{member}-{week}.md` 本地周报文件
- 飞书文档链接（如选择发布）
- Webhook 通知
