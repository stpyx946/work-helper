# Work-Helper 最终设计方案

> 日常工作自动化 | 纯 Skills + Templates + Playwright 浏览器自动化
> 版本: 2.0 (经 team-plan -> team-prd -> team-fix 评审后统一)

---

## 一、项目定位与约束

Work-Helper 是一个 **Claude Code 本地插件**，通过 OMC Skills 编排工作流、Markdown 模板生成内容、Playwright 自动化操作飞书，覆盖三大工作场景：

1. **前后端开发** - 脚手架、代码生成、API 设计、测试、部署
2. **架构设计** - 架构文档、技术选型、ADR、架构评审
3. **飞书文档** - PRD、技术设计、周报、会议纪要、需求跟进

### 硬约束（不可变更）

| 约束 | 说明 |
|------|------|
| 飞书版本 | 企业版 feishu.cn（中国区） |
| 管理权限 | 无管理员权限，无 App ID/Secret |
| API | **不使用飞书 API** |
| MCP | **不使用 MCP Server** |
| 飞书交互 | 通过 Playwright 浏览器自动化模拟用户操作 |
| 技术栈 | 前端 React/Vue，后端 Node/Java |
| CI/CD | GitHub Actions |
| 使用方式 | 团队使用，通过对话式配置 |

### 架构分层

```
┌──────────────────────────────────────────────┐
│              用户对话层                        │
│         Claude Code + CLAUDE.md               │
├──────────────────────────────────────────────┤
│              Skills 编排层                     │
│   skills/dev/ | skills/arch/ | skills/feishu/ │
│   skills/workflow/                            │
├──────────────────────────────────────────────┤
│             模板渲染层                         │
│     templates/ (.md 模板, Agent 渲染)          │
├──────────────────────────────────────────────┤
│          Playwright 自动化层                   │
│    scripts/feishu-*.mjs (Node.js 脚本)        │
│    playwright/ (POM + 登录态 + 工具库)         │
├──────────────────────────────────────────────┤
│             配置管理层                         │
│      config/ (JSON + 对话式配置)               │
├──────────────────────────────────────────────┤
│             基础设施层                         │
│    Playwright Browser | 本地文件系统           │
└──────────────────────────────────────────────┘
```

### 调用链路

```
用户对话 -> Skill (SKILL.md)
              ├-> Agent 读取模板 + 渲染 -> 本地 Markdown 文件
              ├-> Bash tool -> node scripts/feishu-xxx.mjs -> Playwright 操作飞书
              └-> 本地文件生成 (脚手架/代码/文档)
```

---

## 二、项目目录结构（唯一权威定义）

```
work-helper/
├── .claude-plugin/
│   └── plugin.json                    # 插件元数据（无 mcpServers）
├── CLAUDE.md                          # 项目级指令
├── DESIGN.md                          # 本文档
├── package.json                       # 依赖（playwright, marked）
├── .gitignore
│
├── skills/                            # OMC Skills（SKILL.md 约定）
│   ├── AGENTS.md                      # Skills 全局上下文
│   ├── dev/                           # 开发类
│   │   ├── scaffold/SKILL.md
│   │   ├── api-design/SKILL.md
│   │   ├── component-dev/SKILL.md
│   │   ├── code-gen/SKILL.md
│   │   ├── test-gen/SKILL.md
│   │   └── deploy/SKILL.md
│   ├── arch/                          # 架构类
│   │   ├── arch-design/SKILL.md
│   │   ├── tech-select/SKILL.md
│   │   ├── adr/SKILL.md
│   │   └── arch-review/SKILL.md
│   ├── feishu/                        # 飞书文档类
│   │   ├── prd/SKILL.md
│   │   ├── tech-doc/SKILL.md
│   │   ├── weekly-report/SKILL.md
│   │   ├── meeting-notes/SKILL.md
│   │   └── requirement/SKILL.md
│   └── workflow/                      # 工作流类
│       ├── daily-standup/SKILL.md
│       ├── sprint-plan/SKILL.md
│       ├── progress-update/SKILL.md
│       └── retrospective/SKILL.md
│
├── templates/                         # Markdown 模板（Agent 渲染）
│   ├── feishu/                        # 飞书文档模板
│   │   ├── prd.md
│   │   ├── tech-design.md
│   │   ├── weekly-report.md
│   │   ├── meeting-notes.md
│   │   ├── requirement-spec.md
│   │   └── arch-review.md
│   ├── scaffold/                      # 脚手架模板
│   │   ├── react-app/
│   │   ├── vue-app/
│   │   ├── node-api/
│   │   └── java-spring/
│   ├── arch/                          # 架构模板
│   │   ├── adr-template.md
│   │   ├── c4-model.md
│   │   └── tech-selection.md
│   └── code/                          # 代码片段模板
│       ├── react-component.md
│       ├── vue-component.md
│       ├── api-controller.md
│       └── unit-test.md
│
├── playwright/                        # Playwright 自动化层
│   ├── pages/                         # 页面对象模型 (POM)
│   │   ├── base-page.mjs             # 基类（通用等待、截图、错误处理）
│   │   ├── feishu-login-page.mjs     # 登录页
│   │   ├── feishu-doc-page.mjs       # 文档页（创建、编辑、读取）
│   │   ├── feishu-wiki-page.mjs      # 知识库页
│   │   └── feishu-drive-page.mjs     # 云文档列表页
│   ├── selectors.mjs                  # 选择器集中管理（fallback 链）
│   ├── browser-manager.mjs            # 浏览器实例管理
│   ├── wait-helpers.mjs               # 智能等待工具
│   └── stealth.mjs                    # 反检测（可选，默认不启用）
│
├── scripts/                           # Playwright 入口脚本（供 Skill 通过 Bash 调用）
│   ├── feishu-login.mjs              # 交互式登录 + 保存 storageState
│   ├── feishu-create-doc.mjs         # 创建飞书文档
│   ├── feishu-read-doc.mjs           # 读取飞书文档
│   ├── feishu-create-wiki.mjs        # 知识库创建节点
│   ├── feishu-health-check.mjs       # 选择器健康检查
│   └── feishu-debug.mjs              # headed 模式选择器调试
│
├── auth/                              # 登录态存储（gitignore）
│   └── {username}/
│       └── storage-state.json         # Playwright storageState
│
├── config/                            # 配置
│   ├── work-helper.json               # 项目配置（gitignore）
│   └── work-helper.example.json       # 配置示例
│
├── output/                            # 生成的文档输出（gitignore）
│   └── *.md
│
└── docs/                              # 设计文档归档
    ├── architecture.md                # 原始架构设计（参考）
    ├── playwright-feasibility.md      # Playwright 可行性报告（参考）
    ├── skills-design.md               # Skills 详细设计（参考）
    └── review-report.md               # 评审报告（参考）
```

**注意**：
- 无 `src/`、`bridge/`、`.mcp.json`、`tsconfig.json`（不使用 MCP Server）
- 无 `feishu-*-sheet.mjs`（Canvas 渲染不可操作，见"已知不可行操作"）
- 模板文件统一 `.md` 后缀（Agent 渲染，无 Handlebars）
- Playwright 目录统一为 `playwright/`（非 `lib/playwright/`）
- `auth/` 支持多用户隔离

---

## 三、技术选型

| 层面 | 选型 | 理由 |
|------|------|------|
| 运行时 | Node.js >= 20 | Playwright 依赖，package.json engines 约束 |
| 浏览器自动化 | Playwright ^1.50.0 | 最现代的浏览器自动化库，原生支持 Chromium |
| Markdown->HTML | marked ^15.0.0 | 用于剪贴板 HTML 粘贴到飞书 |
| HTML->Markdown | turndown ^7.0.0 | 用于读取飞书文档后转为 Markdown |
| 模板渲染 | Claude Agent 直接渲染 | 零依赖，Agent 读取 .md 模板后完成变量替换 |
| 包管理 | pnpm | 团队统一 |

### package.json 核心依赖

```json
{
  "name": "work-helper",
  "private": true,
  "type": "module",
  "engines": { "node": ">=20" },
  "dependencies": {
    "playwright": "^1.50.0",
    "marked": "^15.0.0",
    "turndown": "^7.0.0"
  }
}
```

---

## 四、插件声明

### plugin.json

```json
{
  "name": "work-helper",
  "version": "1.0.0",
  "description": "日常工作自动化：前后端开发、架构设计、飞书文档（Playwright 自动化）",
  "author": { "name": "your-name" },
  "license": "MIT",
  "skills": "./skills/"
}
```

**注意**：无 `mcpServers` 字段。

---

## 五、Playwright 自动化架构

### 5.1 登录态管理（多用户支持）

**方案**：手动登录一次 -> 保存 Playwright storageState -> 后续 headless 复用

```
auth/
└── {username}/
    └── storage-state.json    # Cookie + localStorage + sessionStorage
```

**首次登录流程**：
```bash
node scripts/feishu-login.mjs --user zhangsan
# 1. 以 headed 模式打开 https://feishu.cn
# 2. 用户手动完成登录（扫码/密码/SSO）
# 3. 检测到登录成功（URL 匹配 /messenger/ 或 /drive/）
# 4. 保存 storageState 到 auth/zhangsan/storage-state.json
# 5. 输出：{"success": true, "user": "zhangsan", "expiresHint": "7-30天"}
```

**后续使用**：
```javascript
// browser-manager.mjs
const context = await browser.newContext({
  storageState: `auth/${username}/storage-state.json`
});
```

**登录态过期检测**：
```javascript
// 每次操作前检查
async function isLoginValid(page) {
  await page.goto('https://feishu.cn/drive/');
  // 如果被重定向到登录页，说明过期
  return !page.url().includes('/accounts/');
}
```

**关键限制**：
- Cookie 有效期 7-30 天，过期需重新执行 `feishu-login.mjs`
- CI/CD 环境不支持（无法交互式登录）
- 同一时间只能有一个 Playwright 实例操作同一用户的飞书

### 5.2 页面对象模型 (POM)

| 页面对象 | 文件 | 职责 |
|----------|------|------|
| BasePage | `playwright/pages/base-page.mjs` | 通用等待、截图、错误处理、重试 |
| FeishuLoginPage | `playwright/pages/feishu-login-page.mjs` | 登录流程 |
| FeishuDocPage | `playwright/pages/feishu-doc-page.mjs` | 文档创建、内容写入（HTML粘贴）、读取 |
| FeishuWikiPage | `playwright/pages/feishu-wiki-page.mjs` | 知识库节点创建、导航 |
| FeishuDrivePage | `playwright/pages/feishu-drive-page.mjs` | 云文档列表、搜索、文件夹导航 |

**注意**：无 FeishuSheetPage - 飞书表格使用 Canvas 渲染，不可通过 DOM 操作。

### 5.3 内容写入策略（统一决策）

**首选方案：剪贴板 HTML 粘贴**

```
Markdown 内容 -> marked 库转 HTML -> clipboard text/html -> Ctrl+V 粘贴到飞书编辑器
```

```javascript
// feishu-doc-page.mjs
async pasteContent(markdownContent) {
  const { marked } = await import('marked');
  const html = marked.parse(markdownContent);

  // 通过剪贴板粘贴 HTML
  await this.page.evaluate(async (htmlContent) => {
    const blob = new Blob([htmlContent], { type: 'text/html' });
    const item = new ClipboardItem({ 'text/html': blob });
    await navigator.clipboard.write([item]);
  }, html);

  // 聚焦编辑器并粘贴
  await this.page.click('[contenteditable="true"]');
  await this.page.keyboard.press('Control+V');
  await this.page.waitForTimeout(1000); // 等待飞书解析粘贴内容
}
```

**Fallback 方案：逐行 Markdown 语法输入**

利用飞书原生 Markdown 快捷转换（输入 `# ` + 空格自动转标题）：

```javascript
async typeMarkdownContent(markdownContent) {
  const lines = markdownContent.split('\n');
  for (const line of lines) {
    await this.page.keyboard.type(line, { delay: 10 });
    await this.page.keyboard.press('Enter');
    await this.page.waitForTimeout(100);
  }
}
```

**何时用 Fallback**：当剪贴板 API 不可用（权限受限）或 HTML 粘贴结果异常时。

### 5.4 文档读取方案

```javascript
async readDocAsMarkdown() {
  // 1. 滚动加载全部内容（飞书按需渲染）
  await this.scrollToBottom();

  // 2. 获取编辑器 innerHTML（保留结构）
  const html = await this.page.$eval(
    '[contenteditable="true"]',
    el => el.innerHTML
  );

  // 3. HTML 转 Markdown（turndown 库）
  const TurndownService = (await import('turndown')).default;
  const turndown = new TurndownService();
  return turndown.turndown(html);
}

async scrollToBottom() {
  let prevHeight = 0;
  while (true) {
    const height = await this.page.evaluate(() => document.body.scrollHeight);
    if (height === prevHeight) break;
    prevHeight = height;
    await this.page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await this.page.waitForTimeout(500);
  }
}
```

### 5.5 选择器管理（Fallback 链）

飞书 CSS 类名含哈希后缀，选择器不稳定。采用 **Fallback 链**机制：

```javascript
// playwright/selectors.mjs
export const selectors = {
  login: {
    phoneInput: [
      '[data-testid="phone-input"]',           // 优先：data-testid
      'input[placeholder*="手机号"]',           // Fallback 1：placeholder 文本
      'input[type="tel"]',                      // Fallback 2：input 类型
    ],
  },
  doc: {
    editor: [
      '[data-testid="doc-editor"]',
      '[contenteditable="true"]',
      '[class*="doc-editor"]',
    ],
    titleInput: [
      '[data-testid="doc-title"]',
      '[placeholder*="无标题"]',
      '[class*="title-input"]',
    ],
    newDocButton: [
      '[data-testid="new-doc-btn"]',
      'button:has-text("新建文档")',
      '[class*="create"] button',
    ],
  },
  wiki: {
    createNode: [
      '[data-testid="wiki-create"]',
      'button:has-text("创建")',
    ],
  },
  drive: {
    searchInput: [
      '[data-testid="search-input"]',
      'input[placeholder*="搜索"]',
    ],
    folderList: [
      '[data-testid="folder-list"]',
      '[class*="folder-list"]',
    ],
  },
};

// 通用选择器查找函数
export async function findElement(page, selectorChain, options = {}) {
  const { timeout = 10000 } = options;
  for (const selector of selectorChain) {
    try {
      const el = await page.waitForSelector(selector, { timeout: timeout / selectorChain.length });
      if (el) return el;
    } catch { continue; }
  }
  throw new Error(`所有选择器均失败: ${JSON.stringify(selectorChain)}`);
}
```

### 5.6 选择器健康检查

```bash
node scripts/feishu-health-check.mjs --user zhangsan
```

- 登录飞书后逐个验证选择器是否能匹配到元素
- 输出报告：有效/失效/跳过
- 可作为定期检查任务运行

### 5.7 选择器更新 SOP

1. 发现选择器失效（健康检查或运行时报错）
2. `node scripts/feishu-debug.mjs --user zhangsan` 以 headed 模式打开飞书
3. DevTools 确认新选择器
4. 更新 `playwright/selectors.mjs` 中对应的 Fallback 链
5. 运行健康检查确认修复

### 5.8 稳定性保障

| 机制 | 实现 |
|------|------|
| 智能等待 | `waitForSelector` + `waitForURL` + 自定义 `waitForEditorReady` |
| 自动重试 | 操作失败后指数退避重试（最多 3 次） |
| 失败截图 | 每次错误自动截图到 `output/screenshots/` |
| 弹窗处理 | 自动关闭飞书常见弹窗（更新提示、引导浮层等） |
| JSON 标准输出 | 所有脚本输出 JSON（供 Skill 解析）|
| 登录态预检 | 操作前自动检查 `isLoginValid()` |

### 5.9 反检测措施

**默认不启用**。飞书是企业内部工具，反自动化检测强度低。

仅在遇到实际拦截时按需启用 `playwright/stealth.mjs`：
- 设置 User-Agent 为真实 Chrome
- 设置合理的 viewport 和 locale
- 屏蔽 `navigator.webdriver` 属性

### 5.10 已知不可行操作

| 操作 | 原因 | 降级方案 |
|------|------|----------|
| 电子表格单元格操作 | Canvas 自绘渲染，DOM 不可操作 | 在飞书文档中用 Markdown 表格代替 |
| 多维表格操作 | Canvas + Flutter Widget 渲染 | 生成 CSV 文件供用户手动导入 |
| 文档内嵌画板操作 | Canvas 渲染 | 生成 Mermaid 代码块代替 |
| 视频/音频播放控制 | 媒体播放器组件 | 不支持 |
| 飞书消息发送 | 消息页面结构复杂 | 暂不支持，后续评估 |

---

## 六、Skills 调用 Playwright 机制

Skill 通过 Bash tool 调用 Node.js 脚本，脚本返回 JSON 结果：

```
SKILL.md 步骤 -> Bash tool: node scripts/feishu-create-doc.mjs '{...}'
                                      |
                                      v
                              脚本启动 Playwright
                              加载 storageState
                              执行页面操作
                              输出 JSON 到 stdout
                                      |
                                      v
                              Agent 解析 JSON 结果
                              向用户报告
```

**脚本标准接口**：

```bash
# 输入：JSON 参数（通过 stdin 或命令行参数）
node scripts/feishu-create-doc.mjs --user zhangsan --input '{"title":"PRD文档","content":"# 内容..."}'

# 输出：JSON 到 stdout
{"success": true, "url": "https://feishu.cn/docx/xxx", "title": "PRD文档"}

# 错误输出：
{"success": false, "error": "登录态已过期", "screenshot": "output/screenshots/error-20260322.png"}
```

---

## 七、Skills 清单 (19 个)

### SKILL.md 标准 frontmatter

```yaml
---
name: skill-name
description: 一句话描述
level: project
triggers:
  - "关键词1"
  - "关键词2"
agent: executor          # 推荐 agent 类型
model: sonnet            # 推荐模型
playwright: false        # 是否依赖 Playwright
---
```

### 7.1 开发类 (6 个)

| Skill | 触发词 | Agent | Model | Playwright | 职责 |
|-------|--------|-------|-------|------------|------|
| scaffold | "脚手架", "新项目", "创建项目" | executor | sonnet | 否 | 从模板创建 React/Vue/Node/Java 项目 |
| api-design | "API设计", "接口设计" | architect | opus | 否 | 设计 RESTful API，输出 OpenAPI 规范 |
| component-dev | "组件开发", "新组件" | executor | sonnet | 否 | 设计组件接口，生成代码+样式+测试 |
| code-gen | "代码生成", "生成代码" | executor | sonnet | 否 | 根据项目规范生成 CRUD/Service 代码 |
| test-gen | "测试生成", "写测试" | test-engineer | sonnet | 否 | 分析目标代码生成单元测试 |
| deploy | "部署", "发布", "CI/CD" | executor | sonnet | 否 | GitHub Actions 配置生成和部署编排 |

### 7.2 架构类 (4 个)

| Skill | 触发词 | Agent | Model | Playwright | 职责 |
|-------|--------|-------|-------|------------|------|
| arch-design | "架构设计", "系统设计" | architect | opus | 否 | C4 模型架构文档 + Mermaid 图 |
| tech-select | "技术选型", "选型" | architect | opus | 否 | 多维度技术方案对比分析报告 |
| adr | "ADR", "架构决策" | architect | sonnet | 否 | 创建/管理架构决策记录 |
| arch-review | "架构评审" | critic | opus | 否 | 多维度架构设计评审 |

### 7.3 飞书文档类 (5 个)

| Skill | 触发词 | Agent | Model | Playwright | 职责 |
|-------|--------|-------|-------|------------|------|
| prd | "PRD", "产品需求", "需求文档" | analyst | opus | 可选 | 需求梳理 -> 模板渲染 -> 本地 MD / 飞书文档 |
| tech-doc | "技术设计", "技术文档" | architect | opus | 可选 | 技术方案 -> 本地 MD / 飞书知识库 |
| weekly-report | "周报", "月报" | writer | haiku | 可选 | git log 汇总 -> 结构化周报 -> 本地 MD / 飞书 |
| meeting-notes | "会议纪要", "纪要" | writer | sonnet | 可选 | 会议要点结构化 -> 本地 MD / 飞书 |
| requirement | "需求梳理", "需求分析" | analyst | opus | 否 | 需求拆解 -> 用户故事 + 任务清单（本地 MD） |

**飞书 Skills 双模式**：
- **本地模式**（默认）：生成 Markdown 到 `output/`，用户自行粘贴到飞书
- **自动模式**（需 Playwright）：自动创建飞书文档并粘贴内容

### 7.4 工作流类 (4 个)

| Skill | 触发词 | Agent | Model | Playwright | 职责 |
|-------|--------|-------|-------|------------|------|
| daily-standup | "站会", "standup", "日报" | writer | haiku | 否 | 汇总 git log + TODO -> 站会内容 |
| sprint-plan | "迭代规划", "sprint" | planner | opus | 否 | Sprint 目标 + 任务分解 + 排期 |
| progress-update | "进度更新", "项目进度" | writer | haiku | 否 | 生成进度报告（本地 Markdown 表格） |
| retrospective | "复盘", "总结", "retro" | analyst | sonnet | 可选 | 结构化复盘 -> 本地 MD / 飞书 |

**注意**：`progress-update` 为纯本地 Markdown 报告，不操作飞书表格（Canvas 不可操作）。如需表格形式，在飞书文档中用 Markdown 表格呈现。

---

## 八、模板系统（Agent 渲染）

### 决策：Agent 直接渲染，不使用模板引擎

Claude Agent 本身就是最强大的"模板引擎"。Skill 中 Agent 读取 `.md` 模板文件，理解模板意图，根据用户输入直接生成最终内容。

**优势**：
- 零依赖（无 Handlebars/EJS）
- 更智能（能理解上下文，动态调整内容）
- 更灵活（循环、条件由 Agent 智能判断，而非程序化处理）

### 模板格式

模板使用 `.md` 后缀，包含 `{{variable}}` 占位符和注释指令：

```markdown
<!-- template: prd -->
<!-- required: project_name -->
<!-- optional: author, date, version -->

# {{project_name}} - 产品需求文档

## 文档信息
- 作者：{{author}}
- 日期：{{date}}
- 版本：{{version}}

## 一、背景与目标
<!-- Agent 根据用户描述填写 -->

## 二、用户故事
<!-- Agent 按照 "作为...我希望...以便..." 格式生成 -->

## 三、功能需求
### 3.1 核心功能
<!-- Agent 根据需求拆解 -->

### 3.2 非功能需求
<!-- Agent 补充性能、安全、可用性要求 -->

## 四、里程碑
<!-- Agent 根据功能复杂度建议时间线 -->
```

### Skill 中的使用方式

```
Step 1: Agent 读取模板 (Read tool: templates/feishu/prd.md)
Step 2: Agent 通过对话收集用户输入（project_name、需求描述等）
Step 3: Agent 基于模板结构 + 用户输入生成完整内容
Step 4: Agent 写入本地文件 (Write tool: output/prd-{date}.md)
Step 5: 可选 - 通过 Playwright 发布到飞书
```

---

## 九、配置管理（对话式配置）

### 配置文件

```
config/work-helper.json          # 项目配置（gitignore）
config/work-helper.example.json  # 配置示例（提交到 git）
```

### 配置结构

```jsonc
{
  "user": {
    "name": "zhangsan",           // 当前用户（对应 auth/{name}/）
    "team": "platform"            // 团队名
  },
  "feishu": {
    "defaultFolder": "",          // 默认文档创建目录的 URL
    "wikiSpaceUrl": ""            // 默认知识库 URL
  },
  "scaffold": {
    "defaultTemplate": "react-app",
    "packageManager": "pnpm"
  },
  "arch": {
    "adrDir": "./docs/adr"
  },
  "git": {
    "repos": []                   // 周报汇总的 git 仓库路径列表
  }
}
```

### 对话式配置

Skill 在 CLAUDE.md 中注册配置指令，用户通过对话完成配置：

```
用户: "配置飞书"
Agent: 读取 config/work-helper.json
       询问：你的飞书用户名？默认文档目录 URL？知识库 URL？
       写入更新后的配置
```

---

## 十、实施路线图

### Phase 1: MVP（第 1 周）

**目标**：4 个核心 Skills + 插件框架 + 模板系统验证

| 任务 | 交付物 |
|------|--------|
| 项目初始化 (package.json, plugin.json, .gitignore) | 可安装的插件骨架 |
| CLAUDE.md + skills/AGENTS.md | 项目指令 |
| scaffold Skill + 2 个脚手架模板 (react-app, node-api) | 验证模板系统 |
| code-gen Skill + 代码模板 | 验证代码生成 |
| prd Skill（本地模式）+ PRD 模板 | 验证飞书文档模板 |
| weekly-report Skill（本地模式）+ 周报模板 | 验证 git log 集成 |
| 对话式配置 Skill | 配置管理 |

**验证标准**：
- `/scaffold` 能创建 React 项目
- `/prd` 能生成结构化 PRD Markdown 到 `output/`
- `/weekly-report` 能汇总 git log 生成周报

### Phase 2: Playwright 飞书集成（第 2-3 周）

| 任务 | 交付物 |
|------|--------|
| Playwright 基础设施 (browser-manager, base-page, selectors) | 自动化框架 |
| feishu-login.mjs + 多用户登录态管理 | 登录流程 |
| feishu-create-doc.mjs + FeishuDocPage (HTML 粘贴) | 文档创建 |
| feishu-read-doc.mjs (滚动加载 + HTML->MD) | 文档读取 |
| feishu-create-wiki.mjs + FeishuWikiPage | 知识库操作 |
| feishu-health-check.mjs + feishu-debug.mjs | 维护工具 |
| 飞书 Skills 升级为双模式（本地+自动）| prd, tech-doc, weekly-report, meeting-notes |

**验证标准**：
- 能通过 Playwright 在飞书创建一个 PRD 文档（HTML 粘贴内容）
- 选择器健康检查通过

### Phase 3: 完善（第 4 周+）

| 任务 | 交付物 |
|------|--------|
| 剩余开发 Skills (api-design, component-dev, test-gen, deploy) | 4 Skills |
| 全部架构 Skills (arch-design, tech-select, adr, arch-review) | 4 Skills |
| 工作流 Skills (daily-standup, sprint-plan, progress-update, retrospective) | 4 Skills |
| requirement Skill | 需求拆解 |
| 更多脚手架模板 (vue-app, java-spring) | 模板 |
| FeishuDrivePage (文件夹导航、搜索) | Playwright 增强 |

---

## 十一、风险与缓解措施

| 风险 | 概率 | 影响 | 缓解措施 |
|------|------|------|----------|
| 飞书前端更新导致选择器失效 | 高 | 中 | Fallback 链 + 健康检查 + 更新 SOP |
| 登录态频繁过期 | 中 | 中 | `launch_persistent_context` + 过期预检 + 预警 |
| 剪贴板 HTML 粘贴格式丢失 | 中 | 中 | Fallback 到逐行 Markdown 输入 |
| 反自动化检测拦截 | 低 | 高 | stealth.mjs 按需启用 |
| 多人并发操作冲突 | 低 | 中 | 文档中明确非并发安全，建议单实例 |
| Playwright 操作速度慢 | 低 | 低 | 首选剪贴板一次性粘贴而非逐字输入 |

### 降级策略

```
Playwright 操作飞书 -> 失败
    |
    v
自动降级: 生成本地 Markdown 文件 (output/)
    |
    v
提示用户: "文档已生成在 output/xxx.md，请手动粘贴到飞书"
```

**降级路径不包含 API**（用户约束）。

---

## 十二、架构决策记录 (ADR)

### ADR-001: Playwright 浏览器自动化 vs 飞书 API

**决策**：使用 Playwright 浏览器自动化。
**上下文**：用户无飞书管理员权限，无法创建自建应用获取 API Token。且用户明确表示不想使用 API。
**后果**：操作速度较慢，依赖 UI 稳定性，但无权限门槛。

### ADR-002: 纯 Skills 架构 vs MCP Server

**决策**：纯 Skills + Templates，不使用 MCP Server。
**上下文**：用户明确不想使用 MCP。Skills 通过 Bash tool 调用 Playwright 脚本可满足需求。
**后果**：架构更简单，无需构建步骤，但无法提供 MCP 工具级别的程序化接口。

### ADR-003: Agent 渲染 vs 模板引擎 (Handlebars)

**决策**：Agent 直接渲染模板（无模板引擎依赖）。
**上下文**：Claude Agent 具备理解模板意图和上下文的能力，比程序化模板引擎更灵活。且避免引入额外依赖。
**后果**：每次渲染消耗少量 token，但质量更高、更灵活。模板中的 `{{#each}}`/`{{#if}}` 由 Agent 理解并处理，而非程序化执行。

### ADR-004: 剪贴板 HTML 粘贴 vs 逐行 Markdown 输入

**决策**：首选剪贴板 HTML 粘贴，逐行 Markdown 输入作为 Fallback。
**上下文**：HTML 粘贴一次性完成全文，效率远高于逐行输入。飞书编辑器对 HTML 粘贴解析成熟。
**后果**：需要 `marked` 依赖做 MD->HTML 转换，但操作速度和稳定性大幅提升。

### ADR-005: storageState vs 持久化浏览器 Profile

**决策**：storageState 为主，persistent_context 为辅。
**上下文**：storageState 更轻量，便于多用户隔离。persistent_context 可能延长登录有效期但更重。
**后果**：多用户各自独立 storageState，过期时需重新登录。

---

## 十三、纯 Playwright 约束下的功能边界

基于可行性分析（详见 docs/playwright-feasibility.md），在不使用 API 的纯 Playwright 方案下：

### 可行（高置信度）

- 创建飞书文档并写入内容（HTML 粘贴）
- 读取飞书文档内容（innerHTML + turndown）
- 在知识库创建节点
- 文件夹导航和搜索
- 文档标题设置
- 基本格式（标题、列表、代码块、表格、粗体/斜体）

### 困难（中等风险，需额外适配）

- 图片插入（需文件上传交互）
- 文档权限设置
- @ 提及他人
- 复杂表格操作（合并单元格等）
- 文档中嵌入的内联表格块

### 不可行（DOM 操作层面）

- 电子表格单元格 **DOM 选择器操作**（Canvas 渲染）
- 多维表格 **DOM 选择器操作**（Canvas + Flutter）
- 画板操作（Canvas）
- 飞书消息发送
- 审批流程操作
- 日历操作

**注意**：Canvas 表格虽然无法通过 DOM 选择器操作，但可通过替代方案操作（见下方"十四、Canvas 表格操作方案"）。需先完成 PoC 验证。

---

## 十四、Canvas 表格操作方案（v2 增补）

> **前置条件**：以下三种方案均为设计阶段方案，**必须先完成 PoC 验证**后才可进入开发。

Canvas 渲染的飞书表格虽然无法通过 DOM 选择器操作单元格，但仍可通过以下三种方式交互：

### 方案优先级

```
A3 (浏览器上下文 HTTP 请求) -> A1 (TSV 剪贴板粘贴) -> A2 (键盘导航) -> 生成本地 CSV
```

### A1. TSV 剪贴板粘贴

**原理**：飞书表格监听标准 `paste` 事件，能解析 TSV（Tab 分隔值）数据填充到单元格。

**核心流程**：
1. 数据格式化为 TSV 字符串
2. 通过名称框（DOM 输入框，非 Canvas）定位到起始单元格
3. 写入剪贴板并 Ctrl+V 粘贴

**关键配置**：browser context 必须授予剪贴板权限：
```javascript
const context = await browser.newContext({
  storageState: `auth/${username}/storage-state.json`,
  permissions: ['clipboard-read', 'clipboard-write'],
});
```

**适用场景**：批量写入数据（< 500 行）
**限制**：无法读取已有数据，无法精确验证粘贴结果（Canvas 不可读取）

### A2. 键盘导航 + 直接输入

**原理**：Canvas 表格仍响应键盘事件。直接键入字符进入编辑模式，Tab/Enter/方向键导航。

**适用场景**：少量单元格修改（< 20 个）
**限制**：速度极慢，位置跟踪困难
**风险**：键盘映射行为（Home/Tab/Enter 的确切行为）需要 PoC 验证

### A3. 复用浏览器登录态发 HTTP 请求

**原理**：飞书 Web 端所有操作最终都是 HTTP 请求。Playwright 的 storageState 已包含用户 Cookie，可在浏览器上下文中通过 `page.evaluate(fetch)` 发起请求。

**与官方开放平台 API 的区别**：

| 维度 | 官方开放平台 API | 浏览器上下文请求 |
|------|-----------------|-----------------|
| 认证 | App ID + Secret -> Token | 浏览器 Cookie（用户已登录） |
| 权限 | 需管理员审批 | 用户自身权限 |
| 文档 | 有完整文档 | 无文档，需逆向工程 |
| 稳定性 | 版本化，承诺兼容 | 无承诺，随时变更 |

**关键硬约束澄清**：

> DESIGN.md 硬约束"不使用飞书 API"的定义范围：
> - **不使用**：飞书官方开放平台 API（需要 App ID/Secret、管理员权限审批的 `open.feishu.cn/open-apis/`）
> - **可使用**：在浏览器上下文中以用户身份发起的请求（本质是"模拟用户在浏览器中的操作"）
> - **需用户确认此界定**

**API 发现工具**：`scripts/feishu-api-capture.mjs` 通过 CDP 协议抓取飞书内部请求，输出端点映射。

**CSRF Token 获取**：支持 5 种提取方式（Cookie、meta 标签、JS 全局变量、localStorage、双重提交 Cookie 模式）。

**适用场景**：表格数据读取 + 写入（A1/A2 无法读取数据）

> **合规风险警告**：浏览器上下文请求使用的是飞书内部 Web API，无官方文档支持。端点可能随飞书更新而变更（估计稳定周期 1-3 个月）。使用逆向工程获取的端点可能违反飞书服务条款。建议获取团队/法务明确认可后再使用 A3 方案。A3 标记为"实验性"，不作为默认方案。

### PoC 验证计划（模块 A 开发前必须完成）

| PoC 项 | 验证内容 | 预计耗时 | 通过标准 |
|--------|----------|----------|----------|
| PoC-1 | TSV 剪贴板粘贴到飞书 Canvas 表格 | 0.5 天 | 粘贴 5x3 数据后飞书表格正确显示 |
| PoC-2 | 键盘映射测试（Home/Tab/Enter/方向键） | 0.5 天 | 记录每个键的实际行为并建立映射表 |
| PoC-3 | 浏览器上下文 fetch 飞书内部端点 | 0.5 天 | 成功读取一个表格的单元格数据 |
| PoC-4 | CSRF Token 提取 | 0.5 天 | 至少一种方式成功获取有效 Token |

**PoC 结果处理**：
- 全部通过 → 进入开发
- A3 失败但 A1 通过 → 仅实现 A1+A2，放弃 A3
- 全部失败 → 放弃模块 A，保留"生成 CSV 文件供手动导入"的降级方案

### 新增文件

```
playwright/
  pages/feishu-sheet-paste-page.mjs    # A1 TSV 粘贴
  pages/feishu-sheet-keyboard-page.mjs # A2 键盘导航
  feishu-api-client.mjs                # A3 浏览器上下文请求客户端
scripts/
  feishu-paste-sheet.mjs               # A1 入口脚本
  feishu-api-sheet.mjs                 # A3 表格操作脚本
  feishu-api-capture.mjs               # A3 API 抓包工具
config/
  feishu-api-endpoints.mjs             # A3 端点定义（标注为推测性）
```

---

## 十五、Webhook 通知系统（v2 增补）

### 架构

```
Skill 执行 -> 事件触发 -> scripts/notify.mjs -> Webhook 适配器 -> 飞书/Discord/Slack/企业微信
```

**关键设计原则**：通知发送失败 **不阻塞** Skill 执行（fire-and-forget + try-catch）。

### 支持的通知渠道

| 渠道 | 获取方式 | 消息格式 |
|------|----------|----------|
| 飞书群机器人 | 群设置 -> 添加自定义机器人（无需管理员权限） | Interactive Card（富文本卡片） |
| Discord | Server Settings -> Integrations -> Webhooks | Embed |
| Slack | App -> Incoming Webhooks | Blocks |
| 企业微信 | 群设置 -> 添加群机器人 | Markdown |

### 通知事件

| 事件 | 触发时机 | 颜色 |
|------|----------|------|
| `skill_completed` | Skill 执行完成 | 绿色 |
| `skill_failed` | Skill 执行失败 | 红色 |
| `feishu_doc_created` | 飞书文档创建成功 | 绿色 |
| `login_expiring` | 登录态即将过期 | 橙色 |
| `login_expired` | 登录态已过期 | 红色 |
| `health_check_result` | 选择器健康检查结果 | 绿色/橙色 |
| `task_analysis_completed` | 任务分析完成 | 蓝色 |

### 调用方式

```bash
# Skill 中通过 Bash tool 调用
node scripts/notify.mjs \
  --event skill_completed \
  --data '{"skill":"prd","title":"用户中心PRD","url":"https://feishu.cn/docx/xxx"}'
```

### 飞书群机器人签名校验

如配置了 `secret`，发送时自动生成 HMAC-SHA256 签名：

```javascript
// timestamp + secret -> sign
const timestamp = Math.floor(Date.now() / 1000);
const sign = crypto.createHmac('sha256', `${timestamp}\n${secret}`).digest('base64');
// 请求体中携带 timestamp 和 sign 字段
```

### 配置

```jsonc
// config/work-helper.json 新增
{
  "webhook": {
    "enabled": true,
    "defaultChannels": ["feishu"],
    "channels": {
      "feishu": {
        "webhookUrl": "",     // 飞书群机器人 Webhook URL
        "secret": ""          // 可选：签名密钥
      }
    },
    "events": {
      "skill_completed": true,
      "skill_failed": true,
      "login_expiring": true,
      "health_check_result": true
    }
  }
}
```

### 新增 Skill

```yaml
---
name: notify-config
description: 配置 Webhook 通知渠道
triggers: ["配置通知", "配置webhook", "setup notification"]
agent: executor
model: haiku
playwright: false
---
```

### 新增文件

```
scripts/notify.mjs          # 统一通知入口（4 个适配器）
skills/workflow/notify-config/SKILL.md
```

### 零额外 npm 依赖

通知系统使用 Node.js 内置 `fetch`（Node >= 20）和 `crypto`，无需额外包。

---

## 十六、任务分析与沟通 Skills（v2 增补）

### 设计决策

> Critic 评审指出：OMC Skill 通过触发词匹配激活，没有程序化调用其他 Skill 的接口。
> **因此 task-pilot 设计为"综合技能"**（步骤完整、自包含），而非"元技能"（调用子 Skill）。

### 16.1 task-pilot — 智能任务分析

```yaml
---
name: task-pilot
description: 收集多源信息，AI 分析任务优先级，生成执行计划并通知
triggers: ["帮我分析任务", "今天要做什么", "task pilot", "任务分析"]
agent: planner
model: opus
playwright: false
---
```

**工作流（自包含，不调用其他 Skill）**：

1. **收集信息**：
   - `git log --since="7 days ago"` 获取近期提交
   - 扫描 TODO.md / docs/tasks.md
   - `grep -rn "TODO\|FIXME"` 扫描代码标记
   - 可选：通过 Playwright 读取飞书待办文档
2. **AI 分析**：优先级排序（P0/P1/P2）、依赖关系、工作量估算
3. **输出任务清单**（Markdown 表格）
4. **主动提问**：确认优先级、补充遗漏、了解阻塞
5. **生成执行计划**（按确认后的优先级排序的行动清单）
6. **通知**：`node scripts/notify.mjs --event task_analysis_completed`

**输出示例**：
```markdown
| # | 任务 | 优先级 | 预估 | 来源 | 建议操作 |
|---|------|--------|------|------|----------|
| 1 | 修复登录 Bug | P0 | 2h | git/FIXME | 直接修复代码 |
| 2 | 用户中心 PRD | P0 | 1h | 飞书待办 | 使用 /prd 生成 |
| 3 | API 接口设计 | P1 | 1.5h | TODO.md | 使用 /api-design 设计 |
```

**注意**：task-pilot 输出"建议操作"列，引导用户手动触发对应 Skill（如 `/prd`），而非程序化调用。

### 16.2 context-loader — 项目上下文加载

```yaml
---
name: context-loader
description: 扫描项目文件，生成标准化上下文摘要，缓存供后续使用
triggers: ["切换项目", "加载上下文", "context load"]
agent: explore
model: haiku
playwright: false
---
```

**增量价值**（相比 Claude 直接读取文件）：
- 标准化输出格式（不同项目统一为相同结构）
- 聚合多源信息（package.json + tsconfig + CI 配置 + README 一次扫描）
- 缓存到 `config/work-helper.json` 的 `projects` 字段供其他 Skill 复用

### 16.3 follow-up — 任务跟进

```yaml
---
name: follow-up
description: 从飞书文档读取待办状态，生成跟进报告并通知
triggers: ["跟进", "follow up", "任务跟进"]
agent: writer
model: sonnet
playwright: true
---
```

**工作流**：
1. 读取飞书待办文档（Playwright）或本地任务文件
2. AI 解析待办项（识别状态、负责人、截止日期）
3. **解析结果确认**：展示给用户确认（防止格式差异导致误判）
4. 生成跟进报告（已完成/进行中/逾期/阻塞）
5. 通过 Webhook 通知

### 新增配置

```jsonc
// config/work-helper.json 新增
{
  "taskPilot": {
    "sources": {
      "git": true,
      "todoFiles": ["TODO.md"],
      "feishuTodoUrl": "",
      "grepPatterns": ["TODO", "FIXME"]
    },
    "autoNotify": true
  },
  "projects": {}
}
```

### 新增文件

```
skills/workflow/task-pilot/SKILL.md
skills/workflow/context-loader/SKILL.md
skills/workflow/follow-up/SKILL.md
templates/workflow/task-report.md
templates/workflow/follow-up-report.md
```

---

## 十七、更新后的实施路线图

```
Phase 1（第 1 周）  : MVP - 4 核心 Skills + 插件骨架
Phase 2（第 2-3 周）: Playwright 飞书集成 - 文档读写
Phase 3（第 4 周）  : 完善 - 剩余 Skills + 模板
Phase 4a（第 5 周） : Webhook 通知 + Canvas PoC 验证
Phase 4b（第 6 周） : Canvas 表格开发（依据 PoC 结果） + task-pilot
Phase 5（第 7 周+） : follow-up + context-loader + 完善
```

| 阶段 | 任务 | 交付物 | 风险 |
|------|------|--------|------|
| Phase 4a 前半 | Webhook 通知系统 | notify.mjs + 4 适配器 + notify-config Skill | 低 |
| Phase 4a 后半 | Canvas PoC（4 项验证） | PoC 报告，更新 playwright-feasibility.md | 中 |
| Phase 4b（PoC 通过时）| A1 TSV 粘贴 + A3 API 客户端 | feishu-sheet Skill | 高 |
| Phase 4b（PoC 失败时）| 保留 CSV 降级方案 | 无额外开发 | — |
| Phase 4b | task-pilot Skill | 综合任务分析 | 低 |
| Phase 5 | follow-up + context-loader | 任务跟进 + 项目切换 | 低 |

---

## 十八、补充 ADR

### ADR-006: Canvas 表格操作策略

**决策**：采用 PoC 验证后的降级链路（A3 -> A1 -> A2 -> CSV）。
**上下文**：v1 评审结论为 Canvas 不可行，但用户需要全自动化。经分析发现 TSV 粘贴、键盘导航、浏览器上下文请求三种替代路径。
**关键**：所有方案均为假设性设计，必须通过 PoC 验证后方可投入开发。

### ADR-007: Webhook 通知系统

**决策**：飞书群机器人为首选通知渠道，通用适配器支持多渠道。
**关键**：通知为辅助功能，发送失败不阻塞 Skill 执行。零额外 npm 依赖。

### ADR-008: task-pilot 综合技能（非元技能）

**决策**：task-pilot 设计为自包含的综合技能，不程序化调用其他 Skill。
**上下文**：OMC Skill 通过触发词匹配激活，无程序化调用接口。task-pilot 输出"建议操作"引导用户手动触发对应 Skill。
**后果**：执行阶段需要用户参与（手动触发子 Skill），但保证了架构的一致性和可靠性。

### ADR-009: "不使用飞书 API" 约束澄清

**决策**：
- "不使用"指飞书官方开放平台 API（`open.feishu.cn/open-apis/`，需 App ID/Secret + 管理员权限）
- 在浏览器上下文中以用户身份发起的请求属于"模拟用户操作"，不在此限制范围内
- A3 方案（浏览器上下文请求）标记为"实验性"，需获得团队/法务认可后使用
