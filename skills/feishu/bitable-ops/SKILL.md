---
name: bitable-ops
description: 飞书多维表格（Bitable）自动化操作，支持字段管理、数据录入、视图创建、子表格创建
level: advanced
triggers:
  - "bitable"
  - "多维表格"
  - "飞书表格"
  - "修改 bitable"
  - "操作 bitable"
  - "创建 bitable 视图"
  - "创建 bitable 子表格"
agent: executor
model: sonnet
playwright: true
---

# 飞书多维表格（Bitable）自动化操作

通过 Playwright 浏览器自动化操作飞书多维表格，不依赖飞书开放平台 API。

## 统一入口

所有操作通过 `scripts/bitable-manager.mjs` 统一管理：

```bash
node scripts/bitable-manager.mjs --action <action> [options]
```

## 支持的操作

| Action | 说明 | 必要参数 |
|--------|------|----------|
| `open` | 打开已有多维表格 | `--url` 或 `--project` |
| `create` | 创建新多维表格 | `--title`，可选 `--template` |
| `add-fields` | 添加/配置字段 | `--url` + `--template`/`--data-file` |
| `fill-data` | 填充数据行 | `--url` + `--template`/`--data-file` |
| `add-subtable` | 添加子数据表 | `--url` + `--template`/`--subtable` |
| `add-view` | 添加视图（看板/甘特图） | `--url` + `--view-type` |
| `rename-table` | 重命名数据表 | `--url` + `--old-name` + `--new-name` |
| `delete-view` | 删除视图 | `--url` + `--view-name` |
| `rename-title` | 重命名标题 | `--url` + `--title` |
| `full-setup` | 完整设置（字段+数据+子表+视图） | `--url`/`--project` + `--template`/`--data-file` |

## 典型用法

### 1. 对已有多维表格执行完整配置

```bash
node scripts/bitable-manager.mjs \
  --action full-setup \
  --url "https://my.feishu.cn/wiki/...?table=...&view=..." \
  --template project-board
```

### 2. 从项目配置读取 URL

```bash
node scripts/bitable-manager.mjs \
  --action full-setup \
  --project "3D模型站项目" \
  --template project-board
```

### 3. 创建新多维表格

```bash
node scripts/bitable-manager.mjs \
  --action create \
  --title "项目任务看板" \
  --template project-board
```

### 4. 仅添加字段

```bash
node scripts/bitable-manager.mjs \
  --action add-fields \
  --url "https://..." \
  --data-file ./my-fields.json
```

### 5. 添加视图

```bash
node scripts/bitable-manager.mjs \
  --action add-view \
  --url "https://..." \
  --view-type 看板
```

### 6. 重命名数据表

```bash
node scripts/bitable-manager.mjs \
  --action rename-table \
  --url "https://..." \
  --old-name "数据表" \
  --new-name "任务看板"
```

### 7. 删除视图

```bash
node scripts/bitable-manager.mjs \
  --action delete-view \
  --url "https://..." \
  --view-name "旧视图"
```

### 8. 重命名标题

```bash
node scripts/bitable-manager.mjs \
  --action rename-title \
  --url "https://..." \
  --title "新项目看板"
```

## 数据模板

模板存放在 `config/bitable-templates/` 目录，JSON 格式：

```json
{
  "name": "模板名称",
  "tables": [
    {
      "name": "主表名称",
      "fields": [
        { "name": "字段名", "type": "text|number|single_select|date|..." }
      ],
      "sampleRows": [
        { "字段名": "值" }
      ],
      "views": [
        { "type": "看板", "name": "视图名称" }
      ]
    }
  ]
}
```

### 可用模板

- `project-board` — 通用项目任务看板（5 任务 + 2 里程碑 + 1 工时）
- `3d-model-site` — 3D模型站项目看板（17 任务 + 5 里程碑 + 4 工时 + 看板/甘特视图）

## 技术架构

### 页面对象：FeishuBitablePage

核心类位于 `playwright/pages/feishu-bitable-page.mjs`，提供以下方法：

| 方法 | 说明 |
|------|------|
| `openBitable(url)` | 打开已有多维表格 |
| `createBitable(title, fields, rows)` | 创建新多维表格 |
| `setTitle(title)` | 设置表格标题 |
| `setupFields(fields)` | 配置字段（重命名已有 + 添加新增） |
| `fillRows(fields, rows)` | 填充数据行 |
| `addSubtable(name, fields, rows)` | 创建子数据表 |
| `addView(type, name)` | 添加视图 |
| `renameTable(oldName, newName)` | 重命名数据表 |
| `deleteView(viewName)` | 删除视图 |

### 关键设计决策

1. **记录卡片填写**：通过 "添加记录" 按钮打开右侧记录卡片，逐字段填写。Canvas 渲染区域无法直接 DOM 操作
2. **日期字段处理**：输入日期后按 Enter 确认，然后点击记录卡片标题区域关闭日历弹窗。不能用 Escape（会触发"记录尚未提交"弹窗）
3. **单选字段处理**：输入搜索文本后按 Enter 创建/选择选项，下一个字段的点击会自动关闭下拉
4. **视图类型映射**：模板中使用简称（看板/甘特图），脚本自动映射为飞书 UI 名称（看板视图/甘特视图）
5. **表切换**：创建子表后需通过 `switchToTableByIndex(0)` 切回主表再创建视图
6. **飞书自定义组件**：复选框使用 `ud__checkbox__wrapper`，需检查 class 中的 "checked" 标记而非 DOM `checked` 属性
7. **标题设置**：breadcrumb 标题区域需要**单击**（非双击）才能进入编辑模式，单击后出现 input 框（class 含 `ud__native-input`），y 坐标约 40px。检测 input 时需放宽 y 坐标阈值到 80px
8. **数据表重命名**：侧边栏展开后双击 `.bitable-new-table-tab__item-name` 进入编辑，input class 为 `table-tab-input`

### 字段类型支持

| 类型代码 | 飞书 UI 名称 | 数据输入方式 |
|----------|-------------|-------------|
| `text` | 文本 | 直接键盘输入 |
| `number` | 数字 | 直接键盘输入 |
| `date` | 日期 | 键盘输入日期字符串 |
| `single_select` | 单选 | 输入 + Enter（创建/选择选项） |
| `multi_select` | 多选 | 输入 + Enter |
| `person` | 人员 | 输入名称 |
| `checkbox` | 复选框 | 空格切换 |

## 依赖

- Node.js >= 20
- Playwright >= 1.40
- 已登录的飞书账号（`auth/default/storage-state.json`）

## 注意事项

1. 首次使用需先运行 `node scripts/feishu-login.mjs` 保存登录态
2. URL 必须包含 `table=` 和 `view=` 查询参数
3. Canvas 数据区域的单元格定位依赖视口大小（默认 1440x900）
4. 每次操作后有适当等待，确保飞书 UI 响应
5. 截图自动保存到 `output/` 目录
