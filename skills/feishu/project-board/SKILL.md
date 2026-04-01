---
name: project-board
description: 飞书项目看板自动化，一站式创建项目空间、甘特图、里程碑、周报多维表格
level: project
triggers:
  - "创建项目"
  - "新建项目"
  - "项目初始化"
  - "project board"
agent: executor
model: sonnet
playwright: true
---

# 飞书项目看板自动化

一键创建完整的项目空间，包括飞书文档、甘特图、里程碑和周报多维表格。

## 步骤

### Step 1: 读取项目看板模板

使用 Read 工具读取模板：`templates/feishu/project-board.md`

理解模板结构（项目概述、团队结构、里程碑、任务看板、周会模板）。

### Step 2: 收集项目信息

与用户交互收集以下信息：

- **项目名称**（必填）：项目的名称
- **团队成员**（必填）：用逗号分隔的成员名单，如 "张三,李四,王五"
- **项目开始日期**（必填）：项目启动日期，格式 YYYY-MM-DD
- **关键里程碑**（必填）：至少提供 2-3 个主要里程碑，每个里程碑包含：
  - 名称
  - 目标日期
  - 交付物

示例：
```
项目名称：用户中心升级
团队成员：张三,李四,王五,赵六
开始日期：2026-04-01
里程碑：
1. 需求确认 - 2026-04-07 - 需求文档签字
2. 设计完成 - 2026-04-14 - UI设计稿定稿
3. 开发完成 - 2026-05-15 - 代码合并到主分支
4. 上线发布 - 2026-05-30 - 生产环境部署
```

### Step 3: 检查项目是否已存在

在创建项目前，先通过 `findProject` 函数检查项目中是否已存在：

```javascript
// 调用 playwright/project-registry.mjs 的 findProject 函数
const existingProject = await findProject(projectName);
```

如果项目已存在：
- 向用户展示：`Project '${projectName}' already exists at [URL]. Update it? [Y/n]`
- 如果用户回答 "Y" 或 "update"，调用 `feishu-update-project.mjs` 更新项目
- 如果用户回答 "N" 或 "skip"，跳过创建步骤

### Step 4: 创建项目空间（仅当项目不存在时）

如果项目不存在，调用 `scripts/feishu-create-project-board.mjs` 创建飞书项目空间：

```bash
node scripts/feishu-create-project-board.mjs \
  --title "{{project_name}}" \
  --members "{{members}}"
```

该脚本返回项目相关链接（文档、多维表格等），并自动注册到 `config/projects.json`。

### Step 5: 生成甘特图

调用 `scripts/feishu-gantt.mjs` 生成初始甘特图：

```bash
node scripts/feishu-gantt.mjs \
  --title "{{project_name}} 甘特图" \
  --tasks "{{tasks_json}}"
```

将输出保存到 `output/{{project_name}}-gantt.md`。

### Step 6: 生成里程碑

调用 `scripts/feishu-milestone.mjs` 生成里程碑列表：

```bash
node scripts/feishu-milestone.mjs \
  --title "{{project_name}} 里程碑" \
  --milestones "{{milestones_json}}"
```

将输出保存到 `output/{{project_name}}-milestone.md`。

### Step 7: 创建项目多维表格（任务看板 + 子表 + 视图）

调用统一 bitable 管理脚本，基于模板完整设置多维表格：

```bash
# 方式1：对已有多维表格配置
node scripts/bitable-manager.mjs \
  --action full-setup \
  --url "{{bitable_url}}" \
  --template project-board

# 方式2：创建新多维表格
node scripts/bitable-manager.mjs \
  --action create \
  --title "{{project_name}} - 任务看板" \
  --template project-board

# 方式3：从项目注册表读取 URL
node scripts/bitable-manager.mjs \
  --action full-setup \
  --project "{{project_name}}" \
  --template project-board
```

模板 `config/bitable-templates/project-board.json` 包含：
- 主表：任务看板（7 字段 + 示例数据）
- 子表：里程碑跟踪、成员工时统计
- 视图：看板视图、甘特图视图

### Step 8: 组装项目看板文档

基于模板 `templates/feishu/project-board.md` 和以上步骤生成的信息，组装完整的项目看板文档：

- 填充项目概述
- 解析团队成员列表
- 填充里程碑信息
- 链接甘特图和里程碑文件
- 生成周会议题模板

保存到 `output/{{project_name}}-project-board.md`。

### Step 9: 返回结果给用户

展示给用户：
- 项目文档链接
- 甘特图文件路径
- 里程碑文件路径
- 周报多维表格链接

### Step 10: 通知

```bash
node scripts/notify.mjs \
  --event skill_completed \
  --data '{"skill":"project-board","title":"{{project_name}} 项目看板创建完成"}'
```

## 输入

| 参数 | 必填 | 默认值 | 说明 |
|------|------|--------|------|
| project_name | 是 | - | 项目名称 |
| members | 是 | - | 团队成员（逗号分隔） |
| start_date | 是 | - | 项目开始日期（YYYY-MM-DD） |
| milestones | 是 | - | 里程碑列表（名称、日期、交付物） |
| publish | 否 | false | 是否发布到飞书 |

## 输出

- `output/{project_name}-project-board.md` 项目看板文档
- `output/{project_name}-gantt.md` 甘特图
- `output/{project_name}-milestone.md` 里程碑
- 飞书多维表格链接（周报）
- Webhook 通知

## 注意事项

- 团队成员列表需要解析为数组格式传递给脚本
- 里程碑需要转换为 JSON 数组格式传递给脚本
- 所有输出文件保存到 output/ 目录
- 如果用户未提供足够的里程碑信息，主动询问补充
