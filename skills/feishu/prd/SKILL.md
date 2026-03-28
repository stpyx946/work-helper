---
name: prd
description: 产品需求文档编写，本地生成 Markdown，可选 Playwright 发布到飞书
level: project
triggers:
  - "PRD"
  - "产品需求"
  - "需求文档"
  - "写PRD"
  - "prd"
agent: analyst
model: opus
playwright: false
---

# PRD 产品需求文档编写

通过 AI 辅助梳理需求，基于模板生成结构化 PRD 文档。支持本地模式（默认）和飞书自动发布模式。

## 步骤

### Step 1: 读取 PRD 模板

使用 Read 工具读取模板：`templates/feishu/prd.md`

理解模板结构（背景、目标、用户故事、功能需求、非功能需求、里程碑、风险）。

### Step 2: 需求梳理对话

与用户交互收集信息：
- **产品/功能名称**
- **背景与目标**：为什么要做？解决什么问题？
- **目标用户**：谁会使用？
- **核心功能描述**：用户自由描述，AI 帮助结构化
- **非功能需求**：性能、安全、可用性有什么要求？
- **时间要求**：有没有 deadline？

引导用户补充遗漏项，主动追问模糊点。

### Step 3: AI 生成 PRD

基于模板结构和收集的信息，Agent 生成完整 PRD：
- 将用户描述转化为结构化的用户故事（作为...我希望...以便...）
- 拆解功能需求为具体的功能点
- 补充合理的非功能需求（如未提及）
- 建议里程碑和验收标准
- 识别潜在风险

### Step 4: 用户确认与修改

展示生成的 PRD 全文，询问：
- 内容是否准确？
- 需要补充或删除哪些部分？
- 优先级排序是否正确？

根据反馈迭代修改。

### Step 5: 保存本地文件

使用 Write 工具保存到 `output/prd-{{project_name}}-{{date}}.md`

### Step 6: 可选 - 发布到飞书

如用户要求发布到飞书（需已配置 Playwright）：
```bash
node scripts/feishu-create-doc.mjs \
  --user {{user}} \
  --title "{{project_name}} PRD" \
  --content-file "output/prd-{{project_name}}-{{date}}.md"
```

### Step 7: 通知

```bash
node scripts/notify.mjs \
  --event skill_completed \
  --data '{"skill":"prd","title":"{{project_name}} PRD"}'
```

### Step 8: 可选 - 关联项目看板

如用户要求关联项目看板多维表格：
```bash
# 在文档末尾插入看板链接
node scripts/feishu-project-board.mjs \
  --user {{user}} \
  --action init \
  --title "{{project_name}}项目看板"
```
然后在文档中使用 `insertBitableLink` 嵌入看板 URL。

## 输入

| 参数 | 必填 | 默认值 | 说明 |
|------|------|--------|------|
| project_name | 是 | - | 产品/功能名称 |
| description | 是 | - | 需求描述（自由文本） |
| publish | 否 | false | 是否发布到飞书 |

## 输出

- `output/prd-{name}-{date}.md` 本地 PRD 文件
- 飞书文档链接（如选择发布）
- Webhook 通知
