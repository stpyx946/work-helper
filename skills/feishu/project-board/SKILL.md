---
name: project-board
description: 创建项目看板多维表格，支持完整项目周期管理（需求→设计→开发→测试→上线）
level: project
triggers:
  - "项目看板"
  - "项目管理"
  - "创建项目"
  - "项目跟踪"
  - "project board"
  - "任务看板"
  - "项目周期"
agent: executor
model: sonnet
playwright: true
---

# 项目管理看板

通过多维表格创建完整项目周期管理看板，支持初始化、添加任务、更新状态，并可在其他飞书文档中引用。

## 步骤

### Step 1: 确认项目信息

与用户交互收集：
- **项目名称**：看板标题（如"XX项目看板"）
- **初始任务列表**（可选）：是否有预设任务？如没有，生成空看板
- **是否发布到飞书**（默认是，需已配置 Playwright）

### Step 2: 初始化项目看板

使用项目模板创建多维表格，包含 9 个标准字段：

| 字段 | 类型 | 选项 |
|------|------|------|
| 任务名称 | text | - |
| 负责人 | text | - |
| 状态 | single_select | 待开始、进行中、已完成、已搁置 |
| 优先级 | single_select | P0-紧急、P1-高、P2-中、P3-低 |
| 阶段 | single_select | 需求、设计、开发、测试、上线 |
| 开始日期 | date | - |
| 截止日期 | date | - |
| 进度 | text | - |
| 备注 | text | - |

```bash
node scripts/feishu-project-board.mjs \
  --user {{user}} \
  --action init \
  --title "{{project_name}}项目看板"
```

如果用户提供了初始任务数据（`--data` 或 `--data-file`），会一并填入。

### Step 3: 添加任务（可选）

用户可在初始化后继续添加任务：

```bash
node scripts/feishu-project-board.mjs \
  --user {{user}} \
  --action add-task \
  --url "{{bitable_url}}" \
  --data '[{"任务名称":"需求分析","负责人":"张三","状态":"进行中","优先级":"P0-紧急","阶段":"需求"}]'
```

也可从 JSON 文件批量导入：

```bash
node scripts/feishu-project-board.mjs \
  --user {{user}} \
  --action add-task \
  --url "{{bitable_url}}" \
  --data-file "./tasks.json"
```

### Step 4: 更新任务状态（可选）

更新指定单元格：

```bash
node scripts/feishu-project-board.mjs \
  --user {{user}} \
  --action update-cell \
  --url "{{bitable_url}}" \
  --row 0 --col 2 --value "已完成"
```

### Step 5: 在文档中引用看板（可选）

如果用户要求创建关联文档（PRD、周报等），在文档末尾插入看板链接：

```bash
# 创建文档并嵌入看板
node scripts/feishu-create-doc.mjs \
  --user {{user}} \
  --title "{{project_name}} PRD" \
  --content-file "output/prd-xxx.md" \
  --embed-bitable "{{bitable_url}}"
```

或使用文档页面的 `insertBitableLink` 方法直接插入。

### Step 6: 保存结果

将看板信息保存到本地：

```
output/project-board-{{project_name}}-{{date}}.json
```

包含：`url`、`title`、`fields`、`rowCount`。

### Step 7: 通知

```bash
node scripts/notify.mjs \
  --event skill_completed \
  --data '{"skill":"project-board","title":"{{project_name}}项目看板"}'
```

## 输入

| 参数 | 必填 | 默认值 | 说明 |
|------|------|--------|------|
| project_name | 是 | - | 项目名称 |
| action | 否 | init | init / add-task / update-cell |
| data | 否 | - | 任务数据（JSON） |
| publish | 否 | true | 是否发布到飞书 |
| embed_in_doc | 否 | false | 是否创建关联文档并嵌入看板 |

## 输出

- `output/project-board-{name}-{date}.json` 看板信息
- 飞书多维表格链接
- 可选：关联的飞书文档链接（含嵌入看板）
- Webhook 通知
