# 项目记忆

- Work-Helper 是 Claude Code 本地插件项目，核心结构为 skills/、templates/、playwright/、scripts/、config/。
- 飞书相关自动化不使用官方开放平台 API，而是通过 Playwright 浏览器自动化操作中国区企业版飞书。
- Feishu Bitable 页面核心逻辑在 `playwright/pages/feishu-bitable-page.mjs`。
- Bitable 网格是 Canvas 渲染，不应依赖 DOM 单元格定位；列头和单元格交互要优先使用 Canvas 坐标点击/双击。
- Bitable 标题与正文文档标题不同，标题重命名需要优先扫描标题区 `input/textarea/contenteditable`，失败时对面包屑标题执行 `dblclick`，必要时再用 `F2` 兜底触发重命名。
- 当前已验证通过的 Bitable 流程包括：标题设置、首列重命名、新增字段、字段命名、首行与多行填充，以及包含 `text`、`single_select`、`date` 的数据集创建。
- 当前已补充并验证的测试资产包括：`output/test-bitable.json`、`output/test-bitable-business.json`、`output/test-bitable-edge.json`。
- 当前已落地的验证说明文档为 `output/bitable-test-guide.md`，内容包含创建命令、截图命令、参数要求与稳定操作结论。
- 业务回归和极端数据测试均已跑通，说明 `_setTitle` 整理后未引入回归，且流程可覆盖空值、长文本、更多列场景。
- 常用验证脚本：`scripts/feishu-create-bitable.mjs` 使用 `--data-file` 或 `--data`；截图验证脚本为 `scripts/verify-doc-screenshot.mjs`。
