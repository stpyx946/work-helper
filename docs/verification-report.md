# DESIGN.md 验证报告

> 验证人：Verifier Agent (worker-6)
> 验证日期：2026-03-22
> 验证范围：DESIGN.md (806行) vs docs/review-report.md 评审报告
> 目标：逐项验证统一的 DESIGN.md 是否解决了评审报告中所有 CRITICAL 和 HIGH 问题

---

## 最终判定：PASS

所有 4 个 CRITICAL 问题和 5 个 HIGH 问题均已解决。文档内部一致，无矛盾，无 MCP/API 残留引用。

---

## CRITICAL 问题验证

### C1. 模板系统是否统一？不应再有 Handlebars/.hbs 引用

**判定：PASS**

证据：
- 第 41 行：`templates/ (.md 模板, Agent 渲染)` -- 明确 .md 后缀 + Agent 渲染
- 第 167 行：`模板文件统一 .md 后缀（Agent 渲染，无 Handlebars）` -- 显式排除 Handlebars
- 第 564-616 行："八、模板系统（Agent 渲染）" 完整章节，标题即为 "Agent 渲染"
- 第 566 行：`决策：Agent 直接渲染，不使用模板引擎`
- 第 571 行：`零依赖（无 Handlebars/EJS）`
- 第 759-763 行：ADR-003 记录决策 "Agent 直接渲染模板（无模板引擎依赖）"
- 全文搜索无 `.hbs` 引用、无 `handlebars` 依赖、无 `.tpl` 后缀
- 模板目录（第 103-124 行）所有文件均为 `.md` 后缀

---

### C2. 是否删除了所有 Canvas 不可操作的设计？是否有"已知不可行操作"章节？

**判定：PASS**

证据：
- 第 166 行：`无 feishu-*-sheet.mjs（Canvas 渲染不可操作，见"已知不可行操作"）` -- 显式声明删除
- 第 276 行：`注意：无 FeishuSheetPage - 飞书表格使用 Canvas 渲染，不可通过 DOM 操作` -- POM 中排除
- 第 454-463 行："5.10 已知不可行操作" 章节完整列出 5 项不可行操作及降级方案：
  - 电子表格单元格操作（Canvas）-> Markdown 表格代替
  - 多维表格操作（Canvas + Flutter）-> CSV 文件手动导入
  - 文档内嵌画板操作（Canvas）-> Mermaid 代码块代替
  - 视频/音频播放控制 -> 不支持
  - 飞书消息发送 -> 暂不支持
- 目录结构（第 68-162 行）中无任何 sheet 相关脚本或 POM 文件
- selectors.mjs（第 359-401 行）中无 `sheet` 选择器集合
- 第 560 行：`progress-update 为纯本地 Markdown 报告，不操作飞书表格`

---

### C3. 内容写入策略是否统一为 HTML 粘贴？是否有 Fallback？

**判定：PASS**

证据：
- 第 279 行：章节标题 "5.3 内容写入策略（统一决策）"
- 第 280 行：`首选方案：剪贴板 HTML 粘贴`
- 第 283 行：转换链路 `Markdown 内容 -> marked 库转 HTML -> clipboard text/html -> Ctrl+V 粘贴到飞书编辑器`
- 第 286-303 行：`pasteContent()` 方法完整实现，使用 `marked.parse()` + `ClipboardItem` + `Ctrl+V`
- 第 306 行：`Fallback 方案：逐行 Markdown 语法输入`
- 第 311-319 行：`typeMarkdownContent()` Fallback 实现
- 第 321 行：Fallback 触发条件明确 "当剪贴板 API 不可用（权限受限）或 HTML 粘贴结果异常时"
- 第 179 行：`marked ^15.0.0` 在 package.json 依赖中
- 第 766-769 行：ADR-004 记录此决策

---

### C4. 目录结构是否唯一且一致？模板后缀是否统一？

**判定：PASS**

证据：
- 第 66 行：章节标题 "二、项目目录结构（唯一权威定义）" -- "唯一权威定义" 明确排他性
- 第 68-162 行：完整目录树，所有路径清晰
- 第 167 行：`模板文件统一 .md 后缀`
- 第 168 行：`Playwright 目录统一为 playwright/（非 lib/playwright/）`
- 第 165 行：`无 src/、bridge/、.mcp.json、tsconfig.json`
- 模板后缀全部为 `.md`（第 103-124 行），无 `.hbs`、`.tpl` 混用
- 代码模板（第 120-124 行）也统一为 `.md` 后缀

---

## HIGH 问题验证

### H1. 选择器是否使用 Fallback 链？是否有健康检查设计？是否有更新 SOP？

**判定：PASS**

证据：
- 第 354-355 行：章节 "5.5 选择器管理（Fallback 链）"
- 第 360-401 行：`selectors.mjs` 中所有选择器均为数组形式（Fallback 链），每个选择器提供 2-3 个候选
  - 优先 `data-testid`，Fallback 到 `placeholder` 文本，再 Fallback 到 `class` 模糊匹配
- 第 404-413 行：`findElement()` 通用函数依次尝试 Fallback 链
- 第 416-425 行："5.6 选择器健康检查" 章节，包含 `feishu-health-check.mjs` 脚本设计
- 第 427-433 行："5.7 选择器更新 SOP" 5 步流程完整
- 第 143-144 行：目录中包含 `feishu-health-check.mjs` 和 `feishu-debug.mjs`

---

### H2. 登录态是否支持多用户？是否有过期检测？是否明确 CI 不支持？

**判定：PASS**

证据：
- 第 228-231 行：`auth/{username}/storage-state.json` 多用户隔离目录结构
- 第 169 行：`auth/ 支持多用户隔离`
- 第 235-240 行：首次登录流程使用 `--user zhangsan` 参数
- 第 252-258 行：`isLoginValid()` 过期检测方法，检查是否被重定向到登录页
- 第 263 行：`CI/CD 环境不支持（无法交互式登录）` -- 显式声明
- 第 264 行：`同一时间只能有一个 Playwright 实例操作同一用户的飞书`
- 第 722 行：风险表中列出 `launch_persistent_context` 作为缓解措施

---

### H3. 是否删除了 API 优先推荐？是否有纯 Playwright 功能边界？

**判定：PASS**

证据：
- 第 22 行：硬约束表 `API | 不使用飞书 API`
- 第 23 行：硬约束表 `MCP | 不使用 MCP Server`
- 第 740 行：`降级路径不包含 API（用户约束）` -- 显式排除 API 降级
- 第 730-738 行：降级策略为 `Playwright 失败 -> 生成本地 Markdown -> 提示用户手动粘贴`
- 第 746-751 行：ADR-001 解释选择 Playwright 而非 API 的原因
- 第 778-806 行："十三、纯 Playwright 约束下的功能边界" 完整章节，分三级列出：
  - 可行（高置信度）：6 项
  - 困难（中等风险）：5 项
  - 不可行：6 项
- 全文无 "API 优先" 或 "推荐使用 API" 的表述

---

### H4. Phase 1 是否精简为 4 个核心 Skills？

**判定：PASS**

证据：
- 第 669 行：`目标：4 个核心 Skills + 插件框架 + 模板系统验证`
- 第 671-681 行：Phase 1 任务表，恰好 4 个 Skills：
  1. `scaffold` Skill + 脚手架模板
  2. `code-gen` Skill + 代码模板
  3. `prd` Skill（本地模式）+ PRD 模板
  4. `weekly-report` Skill（本地模式）+ 周报模板
- 第 683-686 行：验证标准明确（scaffold 创建项目、prd 生成 MD、weekly-report 汇总 git log）
- 与评审报告建议的 4 个 Skills 完全一致

---

### H5. 文档读取是否有滚动加载和 HTML->Markdown 转换？

**判定：PASS**

证据：
- 第 326 行：章节 "5.4 文档读取方案"
- 第 327-339 行：`readDocAsMarkdown()` 方法包含：
  - 第 329 行：`await this.scrollToBottom()` -- 滚动加载全部内容
  - 第 332-333 行：`el.innerHTML` 而非 `textContent` -- 保留 HTML 结构
  - 第 337-339 行：`turndown.turndown(html)` -- HTML->Markdown 转换
- 第 342-351 行：`scrollToBottom()` 完整实现，循环滚动直到高度不再变化
- 第 180 行：`turndown ^7.0.0` 在 package.json 依赖中

---

## 额外检查

### 文档内部是否有矛盾

**判定：PASS**

验证要点：
- 模板系统：全文统一为 "Agent 渲染"（第 41, 167, 564-616, 759-763 行）
- 内容写入：全文统一为 "HTML 粘贴首选 + Markdown 输入 Fallback"（第 279-321, 766-769 行）
- 目录结构：仅第 68-162 行一处定义，标记为"唯一权威定义"
- 模板后缀：全部 `.md`，无混用
- Playwright 目录：统一 `playwright/`
- 选择器集合中无 `sheet` 相关条目，与"已知不可行操作"一致
- Skills 表（第 517-560 行）与 Phase 路线图（第 668-714 行）中的 Skill 名称一致

### plugin.json 是否无 mcpServers

**判定：PASS**

证据：
- 第 206-215 行：plugin.json 内容仅含 name, version, description, author, license, skills 字段
- 第 217 行：`注意：无 mcpServers 字段`

### 是否有 MCP/API 的残留引用

**判定：PASS**

证据：
- 全文仅在硬约束表（第 22-23 行）和注释（第 165 行）中提及 MCP/API，均为"不使用"的声明
- 无 `.mcp.json`、`mcpServers`、`MCP Server` 的使用性引用
- 无飞书 API 调用代码或推荐
- ADR-001（第 746-751 行）和 ADR-002（第 753-757 行）解释了不使用的原因

### Skills 的 Playwright 标记是否准确

**判定：PASS**

证据：
- 开发类（第 519-526 行）：6 个全部 `否` -- 正确，纯本地代码生成
- 架构类（第 530-535 行）：4 个全部 `否` -- 正确，纯本地文档生成
- 飞书文档类（第 539-545 行）：4 个 `可选`，1 个 `否`（requirement）
  - `可选` 对应双模式设计（第 547-549 行），本地模式无需 Playwright，自动模式需要
  - `requirement` 为纯需求分析，不涉及飞书操作，标记 `否` 正确
- 工作流类（第 553-558 行）：`retrospective` 标记 `可选`（可发布到飞书），其余 3 个 `否`
- 第 560 行特别注明 `progress-update` 不操作飞书表格

---

## 评审报告 MEDIUM/LOW 问题在 DESIGN.md 中的处理情况

> 注：以下非验证任务要求，但作为完整性补充。

| 问题 | 状态 | 说明 |
|------|------|------|
| M1 反检测过度 | 已处理 | 第 447-453 行：默认不启用，按需启用 |
| M2 并发冲突 | 已处理 | 第 264 行：明确单实例限制；第 725 行：风险表中列出 |
| M3 doc-search/doc-read 缺失 | 已调整 | 文档读取集成在 feishu-read-doc.mjs（第 141 行），搜索集成在 FeishuDrivePage（第 274 行），非独立 Skill |
| M4 debug 模式 | 已处理 | 第 144 行：独立 `feishu-debug.mjs` 脚本 |
| L1 triggers 命名 | 已统一 | 第 510 行：`triggers`（复数） |
| L2 表格计划矛盾 | 已处理 | 无 Phase 5+ 飞书表格操作计划 |
| L4 Node 版本 | 已处理 | 第 192 行：`"engines": { "node": ">=20" }` |

---

## 验证总结

| 检查项 | 结果 |
|--------|------|
| C1: 模板系统统一 | PASS |
| C2: Canvas 不可行操作处理 | PASS |
| C3: 内容写入策略统一 | PASS |
| C4: 目录结构唯一一致 | PASS |
| H1: 选择器 Fallback + 健康检查 + SOP | PASS |
| H2: 多用户 + 过期检测 + CI 限制 | PASS |
| H3: 无 API 推荐 + 功能边界 | PASS |
| H4: Phase 1 精简为 4 Skills | PASS |
| H5: 滚动加载 + HTML->MD 转换 | PASS |
| 文档内部一致性 | PASS |
| plugin.json 无 mcpServers | PASS |
| 无 MCP/API 残留引用 | PASS |
| Playwright 标记准确 | PASS |

**最终判定：PASS -- 所有 CRITICAL 和 HIGH 问题均已在统一的 DESIGN.md 中解决，文档内部一致，无矛盾。**
