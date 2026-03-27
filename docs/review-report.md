# Work-Helper 设计方案评审报告

> 评审人：Critic Agent (worker-4)
> 评审日期：2026-03-22
> 评审范围：architecture.md, playwright-feasibility.md, skills-design.md, team-plan handoff

---

## 评审结论：PASS WITH CONDITIONS

方案整体方向合理，纯 Skills + Playwright 架构在用户约束下是可行的选择。但存在 **4 个 CRITICAL 问题**和 **5 个 HIGH 问题**必须在实施前解决。不解决 CRITICAL 问题将导致核心功能无法工作或文档间严重自相矛盾。

### 必须满足的条件

1. 统一模板系统方案（Agent 渲染 vs Handlebars），消除文档矛盾
2. 删除或重新设计所有依赖表格 Canvas 操作的 Skills/脚本
3. 统一内容写入策略（剪贴板 HTML 粘贴 vs 逐行 Markdown）并写入 architecture.md
4. 统一三份文档的目录结构描述

---

## CRITICAL（必须修改）

### C1. 模板系统严重矛盾

**描述**：

三份文档对模板系统的描述存在根本性矛盾：

- **architecture.md** (第 1161-1166 行, ADR-003)：明确决策 "由 Claude Agent 直接完成模板变量替换，不使用独立模板引擎"，理由是 "减少依赖和复杂度（无 Handlebars 等库）"。模板文件使用 `.md` 后缀，变量语法为 `{{variable}}`。
- **skills-design.md** (第 944 行, 1055-1143 行)：明确声明 "模板引擎选型与集成（推荐 Handlebars）"，所有模板文件使用 `.hbs` 后缀（Handlebars 专有），且使用 Handlebars 特有语法如 `{{#each}}`, `{{#if}}`。
- **architecture.md** (第 1044 行) 的模板示例中也使用了 `{{#each}}` 和 `{{#if}}`，这本身就与 ADR-003 "不使用模板引擎" 的决策矛盾——这些是 Handlebars 语法，纯文本替换无法处理。

**影响**：

- 开发者不知道应该实现哪种方案
- 模板文件后缀不同（`.md` vs `.hbs`），整个模板目录结构需要重做
- 如果用 Agent 渲染，`{{#each}}` 循环的行为不可预测（Claude 不是模板引擎，处理嵌套循环可能出错）
- 如果用 Handlebars，需要新增依赖和渲染脚本，与 ADR-003 矛盾

**修改建议**：

统一为 **Agent 渲染 + 简化模板语法** 方案：
1. 删除 ADR-003 中关于 Handlebars 的否定性描述与 skills-design.md 中的 Handlebars 推荐，二选一
2. **推荐方案**：使用 Handlebars（skills-design.md 的方案更实际），更新 ADR-003
3. 理由：Agent 渲染虽然灵活，但对 `{{#each items}}` 这样的循环场景处理不稳定，且每次渲染消耗 token。Handlebars 是零配置的轻量模板引擎，在 Node.js 生态中成熟可靠
4. 所有模板统一使用 `.hbs` 后缀
5. 在 `package.json` 中添加 `handlebars` 依赖
6. 编写 `scripts/template-render.mjs` 作为统一渲染入口

---

### C2. Canvas 组件不可操作导致多个功能失效

**描述**：

- **playwright-feasibility.md** (第 13-14 行) 明确指出：飞书电子表格用 **Canvas 自绘渲染引擎**，多维表格用 **Canvas + Flutter Widget 体系**
- **playwright-feasibility.md** (第 271-274 行) 将 "Canvas 渲染的电子表格单元格级操作" 和 "Canvas 渲染的多维表格精确操作" 列为 **不可行/极高风险**
- 但 **architecture.md** 仍然包含以下脚本和 POM 类：
  - `feishu-sheet-page.mjs`（表格页面对象，第 129 行）
  - `feishu-create-sheet.mjs`（创建表格，第 142 行）
  - `feishu-update-sheet.mjs`（更新表格数据，第 143 行）
  - `feishu-read-sheet.mjs`（读取表格数据，第 144 行）
  - `selectors.mjs` 中的 `sheet` 选择器集合（第 819-824 行）
- **skills-design.md** 中的 `progress-update`（第 808 行）说明中提到 "各模块完成百分比"，如果需要更新到飞书表格则不可行

**影响**：

- `FeishuSheetPage` POM 类、`feishu-*-sheet.mjs` 脚本、`sheet` 选择器在 Canvas 渲染下将全部失效
- 任何需要操作飞书表格的 Skill 都无法实现
- 给团队一个错误的预期——以为可以自动化操作飞书表格

**修改建议**：

1. 从 architecture.md 中**删除** `FeishuSheetPage`、所有 `feishu-*-sheet.mjs` 脚本、`sheet` 选择器
2. 在 architecture.md 中新增 "已知不可行操作" 章节，明确列出 Canvas 渲染导致无法自动化的飞书组件
3. `progress-update` Skill 改为纯本地 Markdown 报告，不提供飞书表格更新能力
4. 如果确实需要表格操作，提供降级方案：
   - 方案 A：在飞书文档（而非电子表格）中用 Markdown 表格呈现数据
   - 方案 B：使用飞书文档中的内嵌表格块（这是 DOM 渲染的，可能可操作）
   - 方案 C：生成 CSV 文件供用户手动导入

---

### C3. 内容写入策略矛盾且未做最终决定

**描述**：

两份文档对飞书文档内容写入方式的描述不一致：

- **playwright-feasibility.md** (第 113-134 行) 推荐**方案 A（首选）：Markdown 转 HTML，通过剪贴板以 `text/html` 格式粘贴**，理由是 "最高效的 Playwright 内容写入方式"
- **architecture.md** (第 484-507 行) 的 `FeishuDocPage.typeContent()` 实现的是**逐行 Markdown 语法输入**（方案 B），且代码已经写好
- architecture.md 的 `typeContent()` 方法实现有明显 bug：对 H1/H2 只是 `type` + `Enter`，并没有输入 `# ` 前缀来触发飞书的 Markdown 快捷转换，也没有使用 `Ctrl+Alt+1` 快捷键设置标题级别。注释说 "输入内容后通过快捷键设置" 但代码中并没有快捷键调用

**影响**：

- 开发者不知道应该实现哪种写入策略
- architecture.md 中已有的 `typeContent()` 实现是错误的，直接使用会导致标题、列表等格式全部丢失
- 两种方案的技术复杂度和可靠性完全不同

**修改建议**：

1. **统一为剪贴板 HTML 粘贴方案**（feasibility.md 推荐的方案 A）
2. 理由：
   - 一次性粘贴效率远高于逐行输入
   - 飞书编辑器对 HTML 粘贴的解析较为成熟（用户日常从浏览器复制内容到飞书就是这个路径）
   - 逐行输入在长文档场景下极慢且容易中断
3. 更新 architecture.md 中 `FeishuDocPage` 的实现：
   - 新增 `pasteHtmlContent(html)` 方法作为首选
   - 添加 Markdown-to-HTML 转换步骤（可用 `marked` 库）
   - 保留 `typeContent()` 作为 fallback，但必须修复标题格式 bug
4. 在 `package.json` 中添加 `marked` 依赖
5. 在 ADR 中记录此决策

---

### C4. 三份文档目录结构不一致

**描述**：

- **architecture.md** (第 60-166 行) 定义了详细的目录结构，模板路径为 `templates/feishu/prd.md`（`.md` 后缀）
- **skills-design.md** (第 1057-1143 行) 定义了完全不同的目录结构，模板路径为 `templates/feishu/prd.md.hbs`（`.hbs` 后缀）
- skills-design.md 的模板目录结构比 architecture.md 多出很多子目录（`api/`, `component/`, `codegen/`, `test/`, `deploy/`），这些在 architecture.md 中完全没有提到
- architecture.md 的 `templates/code/` 目录（第 112-117 行，存放 `.tsx.tpl`, `.vue.tpl` 等）在 skills-design.md 中不存在
- architecture.md 的 Playwright 目录为 `playwright/`，但 skills-design.md Phase 2 交付物写的是 `lib/playwright/feishu/`（第 1001 行）

**影响**：

- 这是同一个项目的设计文档，但描述的是两个不同的目录结构
- 开发者按任一文档实现都会与另一份文档冲突
- 代码模板后缀有三种：`.md`, `.hbs`, `.tpl`——到底用哪个？

**修改建议**：

1. 以 skills-design.md 的目录结构为准（更完整），但统一到 architecture.md 中
2. 统一模板后缀为 `.hbs`（如果选 Handlebars）或 `.md`（如果选 Agent 渲染）
3. 删除 architecture.md 中的 `.tpl` 后缀模板
4. 统一 Playwright 目录路径为 `playwright/`（architecture.md 的方案更合理，不需要嵌套在 `lib/` 下）
5. 创建一个 **单一权威的目录结构定义**，其他文档引用它而不是各自定义

---

## HIGH（强烈建议修改）

### H1. 选择器稳定性方案不够具体

**描述**：

- **playwright-feasibility.md** (第 181-194 行) 承认 "CSS Modules 哈希类名" 导致 "选择器频繁失效"
- **architecture.md** (第 766-834 行) 的 `selectors.mjs` 大量使用 `[class*="xxx"]` 模糊匹配，这并不能真正解决哈希类名问题——如果飞书将 `doc-editor` 重命名为 `document-editor`，模糊匹配也会失效
- **architecture.md** 声称用 `data-testid` 优先（第 773 行），但 feasibility.md 明确指出 "飞书不一定暴露 data-testid"（第 191 行）
- 没有任何文档描述**选择器失效后的发现和修复流程**——谁来发现？怎么测试？多快能修复？

**影响**：

- 飞书每次前端发版（约每 1-2 周），所有选择器都可能失效
- 选择器失效 = 所有飞书自动化功能全部不可用
- 没有自动化的选择器健康检查，团队可能在使用时才发现功能失效

**修改建议**：

1. 创建 `scripts/feishu-health-check.mjs` 选择器健康检查脚本：
   - 登录飞书后，逐个验证 `selectors.mjs` 中的选择器是否能匹配到元素
   - 输出报告：哪些选择器有效，哪些失效
   - 可作为 CI 定期任务运行（如每天一次）
2. 在 `selectors.mjs` 中为每个选择器添加 fallback 链（不是单一选择器，而是数组）
3. 制定选择器更新 SOP：发现失效 -> headed 模式打开飞书 -> DevTools 确认新选择器 -> 更新 selectors.mjs -> 运行健康检查

---

### H2. 登录态管理对团队使用的影响被低估

**描述**：

- Cookie 有效期 7-30 天（feasibility.md 第 65 行），意味着团队成员**每月至少需要手动登录 1-4 次**
- 手动登录需要打开 headed 浏览器、完成扫码或密码登录，在远程开发机/CI 环境中不可用
- **architecture.md** (第 153-155 行) 只有一个 `storage-state.json`——这意味着同一台机器上只能保存一个人的登录态
- 多人共用同一开发环境（如共享开发服务器）时会互相覆盖登录态
- 没有登录态过期的**主动检测**机制，只有操作失败时才发现过期

**影响**：

- 团队成员的使用体验会因频繁的登录中断而受损
- 在 CI/CD 或无头环境中完全无法完成登录
- 多人场景下登录态冲突

**修改建议**：

1. 支持多用户登录态：`auth/{username}/storage-state.json`，在配置中指定当前用户
2. 添加登录态过期主动检测：每次 Skill 调用 Playwright 前先快速检查登录态（`isLoginValid`），而不是等操作失败
3. 支持 `launch_persistent_context` 作为替代方案，保持浏览器 profile 持久化，可能延长登录有效期
4. 在文档中明确说明：CI/CD 环境不支持飞书自动化（因为无法交互式登录），飞书功能仅限本地开发环境
5. 考虑登录态过期预警：检查 cookie 的 expires 字段，在过期前 24 小时提醒用户

---

### H3. Playwright 可行性报告建议 "API 优先" 与用户约束直接矛盾

**描述**：

- **playwright-feasibility.md** 第 350-377 行的 "推荐方案" 明确建议 **"API 优先 + Playwright 补充"** 架构
- 第 477 行结论第一条："文档内容写入：优先使用飞书开放平台 API"
- 但用户约束是**不使用飞书 API**（无管理员权限，明确拒绝）
- 这份可行性报告的综合推荐度仅 **3/5**，本质上是在说 "纯 Playwright 方案不太行，建议用 API"
- architecture.md 虽然选择了纯 Playwright，但没有正面回应可行性报告的低评分和 API 优先建议

**影响**：

- 可行性报告和架构设计之间存在逻辑断裂——可行性说 "不太行"，架构说 "就这么干"
- 没有针对 "纯 Playwright 约束下" 的专门风险缓解计划
- 团队可能对方案的可靠性产生怀疑

**修改建议**：

1. 在 playwright-feasibility.md 中增加一个章节 **"纯 Playwright 约束下的可行性评估"**：
   - 剔除 API 相关的推荐
   - 重新评估纯 Playwright 场景下的可行性评分
   - 给出纯 Playwright 下每个功能的可行性等级
2. 在 architecture.md 中新增 **"可行性报告回应"** 章节：
   - 承认可行性报告的低评分
   - 解释为什么在用户约束下仍然选择纯 Playwright
   - 列出针对性的风险缓解措施
   - 明确哪些功能在纯 Playwright 下是可行的，哪些需要降级
3. 将降级策略（feasibility.md 第 285-299 行）中的 "降级路径 1: 飞书开放平台 API" 删除，因为这不可用。降级路径应为：Playwright 失败 -> 生成本地文件 -> 用户手动操作

---

### H4. Skills 数量过多，Phase 1 范围过大

**描述**：

- 总计 19 个 Skills，即使 Phase 1 也有 8 个
- Phase 1 声称 "第 1 周" 完成 8 个 Skills + 模板引擎 + 框架搭建，这个时间估计严重不足
- 很多 Phase 1 的 Skills（如 `api-design`, `arch-design`）本质上是 Claude 的通用能力，不需要专门的 Skill 封装——用户直接跟 Claude 对话就能完成 API 设计和架构设计
- `daily-standup` 在 Phase 1 但依赖 git log 集成，增加了复杂度

**影响**：

- Phase 1 范围过大导致无法按时交付
- 开发精力分散在太多 Skill 上，每个 Skill 质量都不高
- 部分 Skills 的 ROI 很低（Claude 本身就能做的事，包装成 Skill 增加的价值有限）

**修改建议**：

Phase 1 精简为 **4 个核心 Skills**：

| Skill | 理由 |
|-------|------|
| `scaffold` | 项目起步必需，验证模板系统 |
| `code-gen` | 日常高频，验证代码生成 |
| `prd`（本地模式） | 验证飞书模板格式，为 Phase 2 Playwright 打基础 |
| `weekly-report`（本地模式） | 最高频使用场景，git log 集成验证 |

将 `api-design`, `arch-design`, `adr`, `component-dev` 推到 Phase 2 或 Phase 3。这些场景 Claude 原生就能处理得很好，Skill 封装的增量价值低。

---

### H5. 飞书文档读取方案过于简单

**描述**：

- **architecture.md** (第 464-478 行) 的 `readDoc()` 方法仅用 `page.textContent()` 提取文本，这会丢失所有格式信息（标题层级、列表、代码块、表格、图片）
- feasibility.md (第 22 行) 提到 "文档内容按需加载（滚动时才渲染可见区域），长文档需要滚动触发加载"
- 但 `readDoc()` 没有任何滚动逻辑，长文档只能读到首屏内容

**影响**：

- `doc-read` Skill 读取到的内容是不完整的纯文本
- 用户期望读取的飞书文档能保留结构和格式，但实际只能拿到扁平文本
- 长文档读取结果不完整

**修改建议**：

1. 实现滚动加载：在 `readDoc()` 中添加自动滚动到底部的逻辑，确保所有内容加载
2. 使用 `innerHTML` 而非 `textContent`，保留 HTML 结构
3. 添加 HTML-to-Markdown 转换步骤，输出结构化的 Markdown
4. 或者考虑使用飞书文档的 "导出" 功能（如果飞书 UI 提供导出为 Markdown/HTML 的选项）

---

## MEDIUM（建议优化）

### M1. 反检测措施可能过度

**描述**：

- **architecture.md** (第 693-761 行) 的 `stealth.mjs` 包含大量反检测代码（覆盖 `navigator.webdriver`、伪造 `chrome` 对象、伪造 `plugins` 和 `languages`）
- **playwright-feasibility.md** (第 179 行) 自己也说 "飞书作为企业内部工具，其反爬虫/反自动化检测强度通常低于电商、社交等面向公众的平台"
- 过度的反检测代码可能反而引起问题（如某些注入脚本可能与飞书 JS 冲突）

**影响**：

- 增加了不必要的复杂度和维护成本
- 可能引入难以调试的兼容性问题
- 给人一种在做"灰色地带"操作的印象

**修改建议**：

1. Phase 1 只使用最基本的配置（UA、viewport、locale），不注入 stealth 脚本
2. 只有在实际遇到反检测拦截时才逐步添加反检测措施
3. 将 `stealth.mjs` 标记为可选模块

---

### M2. 并发操作飞书的冲突风险未讨论

**描述**：

- 文档声明 "团队使用"（architecture.md 第 20 行），但没有讨论多人同时触发 Playwright 操作飞书时的冲突问题
- 如果两人同时在同一个飞书文件夹创建文档，或同时编辑同一文档，OT 协同可能出现问题
- Playwright 实例间没有任何锁或队列机制

**影响**：

- 多人同时操作可能导致文档创建重复或内容覆盖
- 协同编辑场景下 Playwright 操作可能与人工编辑冲突

**修改建议**：

1. 在文档中明确声明：**Playwright 操作是非并发安全的**，同一时间只应有一个 Playwright 实例操作飞书
2. 如果需要团队并发，考虑添加简单的文件锁机制
3. 在 architecture.md 的 "团队使用安全" 章节补充并发限制说明

---

### M3. doc-search Skill 在 skills-design.md 中缺失

**描述**：

- **architecture.md** (第 76 行) 在目录结构中列出了 `skills/feishu/doc-search/SKILL.md`
- **architecture.md** (第 139 行) 列出了 `feishu-search-doc.mjs` 脚本
- 但 **skills-design.md** 的 19 个 Skills 列表中没有 `doc-search` 和 `doc-read` Skill
- architecture.md 的目录中有 `doc-read/SKILL.md`（第 76 行），但 skills-design.md 也没有

**影响**：

- 两个 Skills 在架构文档中存在但在 Skills 设计文档中消失
- 飞书文档搜索和读取是基础能力，如果不单独成 Skill，需要说明如何在其他 Skill 中使用

**修改建议**：

1. 在 skills-design.md 中补充 `doc-read` 和 `doc-search` 两个 Skill 的设计
2. 或者将它们定义为内部工具函数（不暴露为用户可触发的 Skill），在其他 Skill 中调用
3. 无论哪种方式，需要在两份文档中保持一致

---

### M4. feishu-login.mjs --debug 选择器调试模式未设计

**描述**：

- **architecture.md** (第 779 行) 注释中提到 "使用脚本 feishu-login.mjs --debug 可以交互式检查选择器"
- 但 architecture.md Phase 2 交付物中提到的是 "选择器维护工具 (debug 模式)"（第 1584 行）
- 没有任何文档具体描述这个 debug 模式的功能和实现

**影响**：

- 选择器调试是维护飞书自动化的核心能力，没有具体设计会导致实现时被忽略

**修改建议**：

1. 设计一个独立的 `scripts/feishu-debug.mjs` 脚本（而不是挂在 login 脚本下）
2. 功能：以 headed 模式打开飞书，加载 selectors.mjs，逐个高亮匹配的元素，报告匹配结果

---

## LOW（可选改进）

### L1. SKILL.md frontmatter 的 `triggers` 字段命名不一致

**描述**：

- architecture.md (第 916 行) 使用 `trigger:`（单数）
- skills-design.md (第 43 行) 使用 `triggers:`（复数）

**修改建议**：统一为 `triggers`（复数，因为值是数组）。

---

### L2. progress-update Skill 的 `playwright: false` 但未来计划写飞书表格

**描述**：

- skills-design.md 中 `progress-update` 标记为 `playwright: false`（第 1166 行的总览表），这是正确的
- 但 Phase 5+ 的 "飞书增强" 提到 "飞书表格操作、多维表格联动"（第 1035 行），这与 Canvas 不可操作的结论矛盾

**修改建议**：删除 Phase 5+ 中关于飞书表格/多维表格操作的描述，或注明 "待飞书提供 DOM 渲染的表格组件后再评估"。

---

### L3. `wrapFeishuOperation` 中 `process.exit(1)` 过于激进

**描述**：

- architecture.md (第 673 行) 错误处理中直接 `process.exit(1)`
- 这会阻止 `finally` 块执行（如关闭浏览器），可能导致浏览器进程泄漏

**修改建议**：改为抛出异常，由调用者决定退出时机。确保浏览器在 `finally` 中正确关闭。

---

### L4. 缺少版本兼容性说明

**描述**：

- package.json 中 Playwright 版本为 `^1.50.0`，但没有说明对 Node.js 版本的要求
- 使用了 `import.meta.dirname`（Node.js 21.2+ 或需要 polyfill）

**修改建议**：在 package.json 中添加 `engines` 字段，明确 Node.js 最低版本要求。

---

## 总结

| 级别 | 数量 | 关键问题 |
|------|------|----------|
| CRITICAL | 4 | 模板系统矛盾、Canvas 不可行、内容写入矛盾、目录结构不一致 |
| HIGH | 5 | 选择器稳定性、登录态管理、可行性矛盾、Skills 过多、文档读取不完整 |
| MEDIUM | 4 | 反检测过度、并发冲突、缺失 Skills、debug 模式未设计 |
| LOW | 4 | frontmatter 命名、表格计划矛盾、process.exit、Node 版本 |

### 核心矛盾总结

本次评审发现的最大问题是 **三份文档之间的一致性严重不足**。它们显然是由不同的 agent 独立编写，导致：

1. 模板系统：Agent 渲染 vs Handlebars（根本性矛盾）
2. 内容写入：剪贴板 HTML vs 逐行 Markdown（未做最终决定）
3. 目录结构：三种不同的描述
4. 模板后缀：`.md` vs `.hbs` vs `.tpl`
5. 功能边界：可行性说不行，架构仍然设计了表格操作

**建议在进入实施前，指定一个人（或 agent）负责统一三份文档，消除所有矛盾，产出一份一致的"实施规格说明书"。**

### 最终判定

**PASS WITH CONDITIONS** -- 方案方向正确，约束下的技术选型合理，但必须先解决 4 个 CRITICAL 问题才能进入实施阶段。
