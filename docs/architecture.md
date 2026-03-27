# Work-Helper 架构设计文档

> 纯 Claude Code 插件 + Playwright 浏览器自动化操作飞书

---

## 一、架构概述

### 1.1 核心约束

| 约束 | 说明 |
|------|------|
| 飞书版本 | 企业版 feishu.cn（中国区） |
| 管理权限 | 无管理员权限，无 App ID/Secret |
| API 访问 | 不使用飞书 Open API |
| 飞书交互 | 通过 Playwright 浏览器自动化模拟用户操作 |
| 插件形态 | 纯 Claude Code 插件，无 MCP Server |
| 能力层 | Skills + Templates + Playwright Scripts |
| 技术栈 | 前端 React/Vue，后端 Node/Java，CI/CD GitHub Actions |
| 使用方式 | 团队使用，通过对话式配置 |

### 1.2 架构分层

```
┌─────────────────────────────────────────────────────┐
│                    用户对话层                         │
│              Claude Code + CLAUDE.md                 │
├─────────────────────────────────────────────────────┤
│                   Skills 编排层                       │
│     skills/feishu/ | skills/dev/ | skills/arch/      │
│     skills/workflow/                                 │
├─────────────────────────────────────────────────────┤
│                  模板渲染层                           │
│          templates/ (Markdown + 变量替换)             │
├─────────────────────────────────────────────────────┤
│               Playwright 自动化层                     │
│        scripts/feishu-*.mjs (Node.js 脚本)           │
│        playwright/ (POM + 登录态 + 工具库)            │
├─────────────────────────────────────────────────────┤
│                  配置管理层                           │
│           config/ (JSON + 对话式配置)                 │
├─────────────────────────────────────────────────────┤
│                  基础设施层                           │
│       Playwright Browser | 本地文件系统               │
└─────────────────────────────────────────────────────┘
```

### 1.3 调用链路

```
用户对话 -> Skill(SKILL.md) -> Bash tool -> node scripts/feishu-xxx.mjs -> Playwright 操作飞书
                              -> 模板渲染 -> 本地 Markdown 文件
                              -> 本地文件生成 (脚手架/代码/文档)
```

---

## 二、项目目录结构

```
work-helper/
├── .claude-plugin/
│   └── plugin.json                    # 插件元数据（无 mcpServers）
├── CLAUDE.md                          # 项目级指令（Skills 注册 + 使用指南）
├── package.json                       # 依赖声明（playwright 等）
│
├── skills/                            # Skills 定义
│   ├── AGENTS.md                      # Skills 全局上下文
│   ├── feishu/                        # 飞书文档类
│   │   ├── prd/SKILL.md
│   │   ├── tech-doc/SKILL.md
│   │   ├── weekly-report/SKILL.md
│   │   ├── meeting-notes/SKILL.md
│   │   ├── requirement/SKILL.md
│   │   ├── doc-read/SKILL.md
│   │   └── doc-search/SKILL.md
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
│   └── workflow/                      # 工作流类
│       ├── daily-standup/SKILL.md
│       ├── sprint-plan/SKILL.md
│       ├── progress-update/SKILL.md
│       └── retrospective/SKILL.md
│
├── templates/                         # Markdown 模板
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
│       ├── react-component.tsx.tpl
│       ├── vue-component.vue.tpl
│       ├── api-controller.ts.tpl
│       ├── java-controller.java.tpl
│       └── unit-test.test.ts.tpl
│
├── playwright/                        # Playwright 自动化核心
│   ├── browser-manager.mjs            # 浏览器实例管理 + 登录态持久化
│   ├── stealth.mjs                    # 反检测配置
│   ├── wait-helpers.mjs               # 智能等待工具
│   ├── error-handler.mjs              # 错误处理 + 截图 + 重试
│   ├── pages/                         # Page Object Model
│   │   ├── base-page.mjs              # 基类：通用操作 + SPA 导航
│   │   ├── feishu-login-page.mjs      # 飞书登录页
│   │   ├── feishu-doc-page.mjs        # 飞书文档页
│   │   ├── feishu-wiki-page.mjs       # 飞书知识库页
│   │   ├── feishu-sheet-page.mjs      # 飞书表格页
│   │   └── feishu-drive-page.mjs      # 飞书云文档/文件夹页
│   └── fixtures/                      # 测试/调试固定数据
│       └── selectors.mjs              # 集中管理 CSS/XPath 选择器
│
├── scripts/                           # 可执行脚本（Skills 调用入口）
│   ├── feishu-login.mjs               # 登录并保存会话
│   ├── feishu-create-doc.mjs          # 创建飞书文档
│   ├── feishu-read-doc.mjs            # 读取飞书文档
│   ├── feishu-update-doc.mjs          # 更新飞书文档
│   ├── feishu-search-doc.mjs          # 搜索飞书文档
│   ├── feishu-create-wiki.mjs         # 知识库创建节点
│   ├── feishu-create-sheet.mjs        # 创建表格
│   ├── feishu-update-sheet.mjs        # 更新表格数据
│   ├── feishu-read-sheet.mjs          # 读取表格数据
│   ├── template-render.mjs            # 模板渲染脚本
│   └── config-manager.mjs             # 配置管理脚本
│
├── config/
│   ├── default.json                   # 默认配置
│   ├── work-helper.example.json       # 配置示例
│   └── .gitignore                     # 排除实际配置文件
│
├── auth/                              # 登录态存储（gitignore）
│   ├── .gitignore                     # 排除所有认证文件
│   ├── cookies.json                   # 飞书登录 cookies
│   └── storage-state.json             # Playwright storageState
│
├── output/                            # 生成文件输出目录
│   └── .gitkeep
│
├── docs/
│   └── architecture.md                # 本文件
│
└── tests/
    ├── playwright/                    # Playwright 脚本测试
    └── templates/                     # 模板渲染测试
```

---

## 三、插件声明

### 3.1 plugin.json

```json
{
  "name": "work-helper",
  "version": "1.0.0",
  "description": "日常工作自动化：前后端开发、架构设计、飞书文档（Playwright 浏览器自动化）",
  "author": {
    "name": "your-team"
  },
  "license": "MIT",
  "skills": "./skills/"
}
```

**注意**：无 `mcpServers` 字段。所有飞书操作通过 Skills 调用 Bash tool 执行 Node.js 脚本完成。

### 3.2 package.json

```json
{
  "name": "work-helper",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "scripts": {
    "feishu:login": "node scripts/feishu-login.mjs",
    "feishu:check": "node scripts/feishu-login.mjs --check",
    "test": "node --test tests/**/*.test.mjs"
  },
  "dependencies": {
    "playwright": "^1.50.0"
  },
  "devDependencies": {
    "@playwright/test": "^1.50.0"
  }
}
```

---

## 四、Playwright 自动化层架构

### 4.1 登录态管理

飞书企业版无 API 权限，所有操作必须基于用户登录态。设计如下：

#### 4.1.1 登录流程

```
首次登录（交互式）:
  1. 启动 headed 浏览器（用户可见）
  2. 打开 feishu.cn 登录页
  3. 用户手动完成登录（支持手机号/SSO/扫码）
  4. 检测登录成功（URL 变化 / 特定元素出现）
  5. 调用 context.storageState() 保存完整状态
  6. 保存到 auth/storage-state.json
  7. 关闭浏览器

后续使用（无头）:
  1. 启动 headless 浏览器
  2. 加载 auth/storage-state.json 恢复登录态
  3. 访问目标页验证登录有效
  4. 若过期 -> 提示用户重新登录
```

#### 4.1.2 browser-manager.mjs 核心接口

```javascript
// playwright/browser-manager.mjs

import { chromium } from 'playwright';
import { applyStealthConfig } from './stealth.mjs';
import fs from 'fs/promises';
import path from 'path';

const AUTH_DIR = path.join(import.meta.dirname, '..', 'auth');
const STORAGE_STATE_PATH = path.join(AUTH_DIR, 'storage-state.json');

export async function createBrowserContext(options = {}) {
  const { headed = false } = options;

  const browser = await chromium.launch({
    headless: !headed,
    args: [
      '--disable-blink-features=AutomationControlled',
      '--no-sandbox',
    ],
  });

  const contextOptions = {
    ...applyStealthConfig(),
    locale: 'zh-CN',
    timezoneId: 'Asia/Shanghai',
  };

  // 尝试加载已保存的登录态
  if (await fileExists(STORAGE_STATE_PATH)) {
    contextOptions.storageState = STORAGE_STATE_PATH;
  }

  const context = await browser.newContext(contextOptions);
  return { browser, context };
}

export async function saveLoginState(context) {
  await fs.mkdir(AUTH_DIR, { recursive: true });
  const state = await context.storageState();
  await fs.writeFile(STORAGE_STATE_PATH, JSON.stringify(state, null, 2));
}

export async function isLoginValid(page) {
  try {
    await page.goto('https://feishu.cn/drive/home/', {
      waitUntil: 'domcontentloaded',
      timeout: 15000,
    });
    // 检查是否被重定向到登录页
    const url = page.url();
    return !url.includes('/accounts/') && !url.includes('/login');
  } catch {
    return false;
  }
}

async function fileExists(filePath) {
  try { await fs.access(filePath); return true; }
  catch { return false; }
}
```

#### 4.1.3 登录态有效期策略

| 状态 | 处理 |
|------|------|
| storageState 存在且有效 | 直接使用 headless 模式 |
| storageState 存在但过期 | 提示用户运行 `npm run feishu:login` 重新登录 |
| storageState 不存在 | 提示用户运行 `npm run feishu:login` 首次登录 |
| 操作过程中 session 过期 | 中止操作，返回错误提示重新登录 |

### 4.2 Page Object Model (POM)

#### 4.2.1 基类设计

```javascript
// playwright/pages/base-page.mjs

export class BasePage {
  constructor(page) {
    this.page = page;
  }

  /**
   * SPA 安全导航：导航后等待路由完成 + 动态内容加载
   */
  async navigateTo(url) {
    await this.page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
    // 飞书 SPA 路由切换后等待主内容区渲染
    await this.waitForSPAReady();
  }

  /**
   * 飞书 SPA 就绪检测
   * 策略：等待全局 loading 消失 + 主内容容器可见
   */
  async waitForSPAReady() {
    // 等待顶部 loading bar 消失
    await this.page.waitForSelector('.loading-bar', {
      state: 'hidden',
      timeout: 10000,
    }).catch(() => {});

    // 等待主内容区域出现
    await this.page.waitForSelector('[class*="main-content"], [class*="doc-content"], #root',{
      state: 'visible',
      timeout: 15000,
    }).catch(() => {});

    // 额外等待网络空闲（飞书懒加载多）
    await this.waitForNetworkIdle(1000);
  }

  /**
   * 等待网络空闲：无新请求持续 idleTime ms
   */
  async waitForNetworkIdle(idleTime = 500) {
    try {
      await this.page.waitForLoadState('networkidle', { timeout: 10000 });
    } catch {
      // networkidle 超时不阻塞，飞书有长连接
    }
  }

  /**
   * 安全点击：等待元素可见 + 可交互后再点击
   */
  async safeClick(selector, options = {}) {
    const { timeout = 10000, retries = 2 } = options;
    for (let i = 0; i <= retries; i++) {
      try {
        await this.page.waitForSelector(selector, {
          state: 'visible',
          timeout,
        });
        await this.page.click(selector, { timeout });
        return;
      } catch (e) {
        if (i === retries) throw e;
        await this.page.waitForTimeout(500);
      }
    }
  }

  /**
   * 安全输入：清空后输入，支持飞书富文本编辑器
   */
  async safeType(selector, text, options = {}) {
    const { delay = 30, clear = true } = options;
    await this.page.waitForSelector(selector, { state: 'visible', timeout: 10000 });
    if (clear) {
      await this.page.click(selector, { clickCount: 3 }); // 全选
      await this.page.keyboard.press('Backspace');
    }
    await this.page.type(selector, text, { delay });
  }

  /**
   * 截图保存（调试/错误记录）
   */
  async takeScreenshot(name) {
    const screenshotDir = path.join(import.meta.dirname, '..', '..', 'output', 'screenshots');
    await fs.mkdir(screenshotDir, { recursive: true });
    const filePath = path.join(screenshotDir, `${name}-${Date.now()}.png`);
    await this.page.screenshot({ path: filePath, fullPage: true });
    return filePath;
  }
}
```

#### 4.2.2 飞书文档页 (FeishuDocPage)

```javascript
// playwright/pages/feishu-doc-page.mjs

import { BasePage } from './base-page.mjs';
import { SELECTORS } from '../fixtures/selectors.mjs';

export class FeishuDocPage extends BasePage {
  /**
   * 创建新文档
   * @param {string} title 文档标题
   * @param {string} content Markdown 内容（将逐行输入）
   * @param {object} options { folderId, spaceId }
   */
  async createDoc(title, content, options = {}) {
    // 1. 导航到飞书文档首页或指定文件夹
    const baseUrl = options.folderId
      ? `https://feishu.cn/drive/folder/${options.folderId}`
      : 'https://feishu.cn/drive/home/';
    await this.navigateTo(baseUrl);

    // 2. 点击"新建" -> "文档"
    await this.safeClick(SELECTORS.drive.newButton);
    await this.safeClick(SELECTORS.drive.newDocOption);
    await this.waitForSPAReady();

    // 3. 等待编辑器加载
    await this.page.waitForSelector(SELECTORS.doc.editor, {
      state: 'visible',
      timeout: 20000,
    });

    // 4. 输入标题
    await this.page.click(SELECTORS.doc.titleInput);
    await this.page.keyboard.type(title, { delay: 20 });
    await this.page.keyboard.press('Enter');

    // 5. 输入内容（按行输入，模拟真实用户）
    await this.typeContent(content);

    // 6. 等待自动保存
    await this.page.waitForTimeout(2000);

    // 7. 获取文档 URL
    const docUrl = this.page.url();
    return { url: docUrl, title };
  }

  /**
   * 读取文档内容
   * @param {string} docUrl 文档 URL 或 token
   */
  async readDoc(docUrl) {
    const url = docUrl.startsWith('http') ? docUrl : `https://feishu.cn/docx/${docUrl}`;
    await this.navigateTo(url);

    await this.page.waitForSelector(SELECTORS.doc.editor, {
      state: 'visible',
      timeout: 20000,
    });

    // 提取文档文本内容
    const title = await this.page.textContent(SELECTORS.doc.titleInput).catch(() => '');
    const content = await this.page.textContent(SELECTORS.doc.editor).catch(() => '');

    return { title: title.trim(), content: content.trim(), url: this.page.url() };
  }

  /**
   * 向编辑器输入格式化内容
   * 使用飞书文档快捷键实现格式化
   */
  async typeContent(markdownContent) {
    const lines = markdownContent.split('\n');

    for (const line of lines) {
      if (line.startsWith('# ')) {
        // H1: 输入内容后通过快捷键设置
        await this.page.keyboard.type(line.slice(2), { delay: 15 });
        // 飞书文档使用 Ctrl+Alt+1 设置 H1
        await this.page.keyboard.press('Enter');
      } else if (line.startsWith('## ')) {
        await this.page.keyboard.type(line.slice(3), { delay: 15 });
        await this.page.keyboard.press('Enter');
      } else if (line.startsWith('- ')) {
        await this.page.keyboard.type(line, { delay: 15 });
        await this.page.keyboard.press('Enter');
      } else if (line.trim() === '') {
        await this.page.keyboard.press('Enter');
      } else {
        await this.page.keyboard.type(line, { delay: 15 });
        await this.page.keyboard.press('Enter');
      }
    }
  }
}
```

#### 4.2.3 其他 POM 类

| 类名 | 文件 | 职责 |
|------|------|------|
| `FeishuLoginPage` | `feishu-login-page.mjs` | 检测登录状态、等待手动登录完成 |
| `FeishuDocPage` | `feishu-doc-page.mjs` | 文档 CRUD（创建、读取、更新、搜索） |
| `FeishuWikiPage` | `feishu-wiki-page.mjs` | 知识库节点管理（创建、导航、编辑） |
| `FeishuSheetPage` | `feishu-sheet-page.mjs` | 表格操作（创建、读写单元格） |
| `FeishuDrivePage` | `feishu-drive-page.mjs` | 云空间导航（文件夹浏览、文件搜索） |

### 4.3 飞书 SPA 动态加载处理

飞书是典型的 SPA 应用，存在以下特殊性：

#### 4.3.1 路由切换策略

```javascript
// playwright/wait-helpers.mjs

/**
 * 等待飞书 SPA 路由切换完成
 * 飞书内部使用 history API，不会触发完整页面加载
 */
export async function waitForRouteChange(page, expectedUrlPart, timeout = 15000) {
  await page.waitForURL(`**/*${expectedUrlPart}*`, { timeout });
  // 路由切换后内容渲染需要额外时间
  await page.waitForTimeout(500);
  // 等待主内容区域更新
  await page.waitForFunction(() => {
    const main = document.querySelector('[class*="main-content"], [class*="doc-content"]');
    return main && main.children.length > 0;
  }, { timeout: 10000 });
}

/**
 * 等待飞书懒加载组件
 * 飞书大量使用 React.lazy + Suspense
 */
export async function waitForLazyComponent(page, selector, timeout = 15000) {
  // 先等待 Suspense fallback 出现
  await page.waitForSelector(selector, { state: 'attached', timeout: 5000 }).catch(() => {});
  // 再等待实际内容渲染完成（非 skeleton/loading 状态）
  await page.waitForFunction(
    (sel) => {
      const el = document.querySelector(sel);
      if (!el) return false;
      // 排除 skeleton/loading 状态
      const hasLoading = el.querySelector('[class*="skeleton"], [class*="loading"], [class*="spin"]');
      return !hasLoading;
    },
    selector,
    { timeout }
  );
}

/**
 * 等待飞书编辑器就绪
 * 文档编辑器加载较慢，需要专门的等待策略
 */
export async function waitForEditorReady(page, timeout = 20000) {
  // 等待编辑器容器出现
  await page.waitForSelector('[class*="doc-editor"], [data-testid*="editor"]', {
    state: 'visible',
    timeout,
  });
  // 等待编辑器可交互（contenteditable=true）
  await page.waitForFunction(() => {
    const editor = document.querySelector('[contenteditable="true"]');
    return editor !== null;
  }, { timeout: 10000 });
}
```

#### 4.3.2 飞书 SPA 关键挑战与应对

| 挑战 | 策略 |
|------|------|
| 路由切换不触发 load 事件 | 使用 `waitForURL` + `waitForFunction` 组合等待 |
| 懒加载组件（React.lazy） | 先等待 attached，再等待 skeleton 消失 |
| 文档编辑器异步初始化 | 等待 `contenteditable="true"` 元素出现 |
| 长连接（WebSocket）导致 networkidle 永不触发 | 设置 networkidle 超时兜底，不依赖其完成 |
| 动态 class name（CSS Modules/hash） | 使用 `[class*="xxx"]` 模糊匹配 + `data-testid` |
| 弹窗/Toast 遮挡 | 操作前检测并关闭弹窗 |
| 内容虚拟滚动 | 滚动到目标位置后等待渲染 |

### 4.4 稳定性保障

#### 4.4.1 自动重试机制

```javascript
// playwright/error-handler.mjs

/**
 * 带重试的操作执行器
 */
export async function withRetry(fn, options = {}) {
  const { maxRetries = 3, retryDelay = 1000, onRetry, screenshotPage } = options;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn(attempt);
    } catch (error) {
      if (attempt === maxRetries) {
        // 最终失败时截图
        if (screenshotPage) {
          const screenshotPath = await takeErrorScreenshot(screenshotPage, error);
          error.screenshotPath = screenshotPath;
        }
        throw error;
      }

      // 重试前回调
      if (onRetry) {
        await onRetry(error, attempt + 1);
      }

      // 指数退避
      const delay = retryDelay * Math.pow(2, attempt);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
}

/**
 * 错误截图
 */
async function takeErrorScreenshot(page, error) {
  const fs = await import('fs/promises');
  const path = await import('path');
  const dir = path.join(import.meta.dirname, '..', 'output', 'screenshots', 'errors');
  await fs.mkdir(dir, { recursive: true });
  const name = `error-${Date.now()}.png`;
  const filePath = path.join(dir, name);
  await page.screenshot({ path: filePath, fullPage: true });
  return filePath;
}

/**
 * 飞书操作统一错误处理包装器
 */
export function wrapFeishuOperation(operationName, fn) {
  return async (...args) => {
    const startTime = Date.now();
    try {
      const result = await fn(...args);
      const duration = Date.now() - startTime;
      console.log(JSON.stringify({
        status: 'success',
        operation: operationName,
        duration,
        result,
      }));
      return result;
    } catch (error) {
      const duration = Date.now() - startTime;
      console.error(JSON.stringify({
        status: 'error',
        operation: operationName,
        duration,
        error: error.message,
        screenshotPath: error.screenshotPath || null,
      }));
      process.exit(1);
    }
  };
}
```

#### 4.4.2 稳定性策略汇总

| 策略 | 实现 |
|------|------|
| 智能等待 | 多层等待：domcontentloaded -> SPA ready -> 目标元素 visible |
| 自动重试 | 指数退避，最多 3 次，可配置 |
| 失败截图 | 每次错误自动截图保存到 `output/screenshots/errors/` |
| 弹窗处理 | 操作前自动检测并关闭遮挡弹窗 |
| 超时兜底 | 所有等待设置合理超时，避免无限挂起 |
| JSON 输出 | 脚本输出标准化 JSON，Skill 层解析结果 |
| 操作日志 | 每个操作记录耗时和结果，便于排查 |

### 4.5 反检测措施

```javascript
// playwright/stealth.mjs

/**
 * Playwright 反检测配置
 * 绕过飞书可能的 WebDriver 检测
 */
export function applyStealthConfig() {
  return {
    // 设置真实的 User-Agent
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',

    // 设置真实的视口尺寸
    viewport: { width: 1920, height: 1080 },

    // 设置设备像素比
    deviceScaleFactor: 1,

    // 设置语言
    locale: 'zh-CN',

    // 设置时区
    timezoneId: 'Asia/Shanghai',

    // 权限
    permissions: ['clipboard-read', 'clipboard-write'],

    // 禁用 WebRTC 泄露
    bypassCSP: true,
  };
}

/**
 * 在页面加载前注入反检测脚本
 * 需要在 context.newPage() 后、page.goto() 前调用
 */
export async function injectStealthScripts(page) {
  await page.addInitScript(() => {
    // 覆盖 navigator.webdriver
    Object.defineProperty(navigator, 'webdriver', {
      get: () => false,
    });

    // 覆盖 chrome automation 标记
    window.chrome = {
      runtime: {},
      loadTimes: function() {},
      csi: function() {},
      app: {},
    };

    // 覆盖 Permissions API
    const originalQuery = window.navigator.permissions.query;
    window.navigator.permissions.query = (parameters) =>
      parameters.name === 'notifications'
        ? Promise.resolve({ state: Notification.permission })
        : originalQuery(parameters);

    // 覆盖 plugins 长度（正常浏览器 > 0）
    Object.defineProperty(navigator, 'plugins', {
      get: () => [1, 2, 3, 4, 5],
    });

    // 覆盖 languages
    Object.defineProperty(navigator, 'languages', {
      get: () => ['zh-CN', 'zh', 'en'],
    });
  });
}
```

### 4.6 选择器管理

```javascript
// playwright/fixtures/selectors.mjs

/**
 * 飞书页面选择器集中管理
 *
 * 命名规范：
 * - 优先使用 data-testid（最稳定）
 * - 其次使用 [class*="xxx"] 模糊匹配（抗 hash 变化）
 * - 最后使用精确文本匹配 text="xxx"
 *
 * 维护说明：
 * - 飞书 UI 更新后可能需要更新选择器
 * - 每个选择器附带注释说明用途
 * - 使用脚本 feishu-login.mjs --debug 可以交互式检查选择器
 */
export const SELECTORS = {
  login: {
    phoneInput: 'input[placeholder*="手机号"]',
    passwordInput: 'input[type="password"]',
    loginButton: 'button:has-text("登录")',
    qrcodeTab: 'text="扫码登录"',
    // 登录成功标志
    avatar: '[class*="avatar"], [data-testid*="avatar"]',
  },

  drive: {
    // 云空间页
    newButton: 'button:has-text("新建"), [class*="create-btn"]',
    newDocOption: 'text="文档"',
    newSheetOption: 'text="表格"',
    searchInput: 'input[placeholder*="搜索"]',
    fileList: '[class*="file-list"], [class*="drive-list"]',
    fileItem: '[class*="file-item"], [class*="drive-item"]',
  },

  doc: {
    // 文档编辑器
    titleInput: '[class*="doc-title"] [contenteditable], [data-testid*="title"]',
    editor: '[class*="doc-editor"] [contenteditable="true"], [class*="ne-editor"]',
    toolbar: '[class*="toolbar"], [class*="doc-toolbar"]',
    // 保存状态
    saveIndicator: '[class*="save-status"], text="已保存"',
  },

  wiki: {
    // 知识库
    sidebar: '[class*="wiki-sidebar"], [class*="wiki-tree"]',
    newNode: 'button:has-text("新建"), [class*="add-node"]',
    nodeTitle: '[class*="node-title"] [contenteditable]',
    nodeContent: '[class*="wiki-doc-content"] [contenteditable="true"]',
  },

  sheet: {
    // 表格
    cell: '[class*="cell"], td[class*="sheet-cell"]',
    cellInput: '[class*="cell-editor"] input, [class*="cell-editor"] textarea',
    sheetTab: '[class*="sheet-tab"]',
    addRow: 'button:has-text("添加行"), [class*="add-row"]',
  },

  common: {
    // 通用元素
    loading: '[class*="loading"], [class*="spinner"], [class*="skeleton"]',
    modal: '[class*="modal"], [role="dialog"]',
    modalClose: '[class*="modal-close"], [aria-label="关闭"]',
    toast: '[class*="toast"], [class*="message"]',
    dropdown: '[class*="dropdown"], [role="listbox"]',
  },
};
```

---

## 五、Skills 调用 Playwright 的机制

### 5.1 调用链路

```
用户对话
  │
  ▼
Skill (SKILL.md) 编排步骤
  │
  ├─ Step 1: Agent 交互（收集需求/参数）
  │
  ├─ Step 2: 读取模板 -> 变量替换 -> 生成内容
  │           (Read tool 读取 templates/xxx.md + Agent 渲染)
  │
  ├─ Step 3: 调用 Playwright 脚本操作飞书
  │           Bash tool -> node scripts/feishu-create-doc.mjs --title "xxx" --content-file ./output/temp.md
  │
  └─ Step 4: 解析脚本 JSON 输出，返回结果给用户
```

### 5.2 脚本标准接口

所有 `scripts/feishu-*.mjs` 脚本遵循统一接口规范：

**输入**：命令行参数（使用 `process.argv` 解析）

```bash
# 创建文档
node scripts/feishu-create-doc.mjs \
  --title "技术设计文档" \
  --content-file "./output/temp-content.md" \
  --folder-id "fldcnXXX"   # 可选

# 读取文档
node scripts/feishu-read-doc.mjs \
  --url "https://feishu.cn/docx/xxx" \
  --output-file "./output/doc-content.md"  # 可选

# 搜索文档
node scripts/feishu-search-doc.mjs \
  --query "技术设计" \
  --limit 10
```

**输出**：标准化 JSON（stdout）

```json
{
  "status": "success",
  "operation": "create_doc",
  "duration": 5234,
  "result": {
    "url": "https://feishu.cn/docx/xxx",
    "title": "技术设计文档"
  }
}
```

**错误输出**：

```json
{
  "status": "error",
  "operation": "create_doc",
  "duration": 3100,
  "error": "登录态已过期，请运行 npm run feishu:login 重新登录",
  "screenshotPath": "output/screenshots/errors/error-1711100000.png"
}
```

### 5.3 Skill 调用示例 (SKILL.md)

```markdown
---
name: prd
description: 生成 PRD 并发布到飞书文档
trigger:
  - PRD
  - 产品需求
  - 需求文档
---

# PRD 生成 Skill

## 步骤

### Step 1: 需求收集
与用户对话，收集以下信息：
- 产品/功能名称
- 背景与目标
- 用户故事 / 核心场景
- 功能范围（包含/不包含）
- 非功能需求
- 里程碑/时间线

### Step 2: 模板渲染
1. 读取模板文件 `templates/feishu/prd.md`
2. 将收集的信息填入模板变量
3. 生成完整 PRD 内容
4. 将生成内容写入临时文件 `output/temp-prd.md`

### Step 3: 用户确认
展示生成的 PRD 内容给用户，确认后继续。

### Step 4: 发布到飞书
执行命令将 PRD 发布到飞书文档：

```bash
node scripts/feishu-create-doc.mjs \
  --title "{{title}}" \
  --content-file "./output/temp-prd.md" \
  --folder-id "{{folder_id}}"
```

### Step 5: 返回结果
解析脚本输出的 JSON，向用户展示：
- 飞书文档链接
- 本地副本路径

同时保留 `output/temp-prd.md` 作为本地备份。
```

### 5.4 脚本入口示例

```javascript
// scripts/feishu-create-doc.mjs

import { createBrowserContext, saveLoginState, isLoginValid } from '../playwright/browser-manager.mjs';
import { FeishuDocPage } from '../playwright/pages/feishu-doc-page.mjs';
import { injectStealthScripts } from '../playwright/stealth.mjs';
import { withRetry, wrapFeishuOperation } from '../playwright/error-handler.mjs';
import fs from 'fs/promises';

// 解析命令行参数
function parseArgs() {
  const args = process.argv.slice(2);
  const params = {};
  for (let i = 0; i < args.length; i += 2) {
    const key = args[i].replace(/^--/, '').replace(/-([a-z])/g, (_, c) => c.toUpperCase());
    params[key] = args[i + 1];
  }
  return params;
}

const main = wrapFeishuOperation('create_doc', async () => {
  const params = parseArgs();

  if (!params.title) {
    throw new Error('缺少必填参数 --title');
  }

  // 读取内容文件
  let content = '';
  if (params.contentFile) {
    content = await fs.readFile(params.contentFile, 'utf-8');
  }

  // 创建浏览器上下文
  const { browser, context } = await createBrowserContext();

  try {
    const page = await context.newPage();
    await injectStealthScripts(page);

    // 验证登录态
    if (!(await isLoginValid(page))) {
      throw new Error('登录态已过期，请运行 npm run feishu:login 重新登录');
    }

    // 创建文档（带重试）
    const docPage = new FeishuDocPage(page);
    const result = await withRetry(
      () => docPage.createDoc(params.title, content, {
        folderId: params.folderId,
      }),
      { maxRetries: 2, screenshotPage: page }
    );

    return result;
  } finally {
    await browser.close();
  }
});

main();
```

---

## 六、模板系统设计

### 6.1 模板格式

所有模板使用纯 Markdown，通过变量占位符实现动态内容。

#### 6.1.1 变量语法

| 功能 | 语法 | 说明 |
|------|------|------|
| 简单变量 | `{{variable_name}}` | 直接替换 |
| 带默认值 | `{{variable_name\|默认值}}` | 变量未提供时使用默认值 |
| 内置变量 | `{{CURRENT_DATE}}` | 自动填充当前日期 `YYYY-MM-DD` |
| 内置变量 | `{{CURRENT_TIME}}` | 自动填充当前时间 `HH:mm` |
| 内置变量 | `{{AUTHOR}}` | 从配置读取作者名 |
| 条件段落 | `{{#if var}}...{{/if}}` | 条件性包含/排除段落 |
| 循环 | `{{#each items}}...{{/each}}` | 列表/表格行生成 |

#### 6.1.2 模板示例 (templates/feishu/prd.md)

```markdown
# {{product_name}} - 产品需求文档

| 属性 | 值 |
|------|------|
| 文档作者 | {{AUTHOR}} |
| 创建日期 | {{CURRENT_DATE}} |
| 版本 | {{version|v1.0}} |
| 状态 | {{status|草稿}} |
| 评审人 | {{reviewers|待定}} |

---

## 一、背景与目标

### 1.1 背景

{{background}}

### 1.2 目标

{{objectives}}

---

## 二、用户故事

{{#each user_stories}}
### 故事 {{index}}: {{title}}

**作为** {{role}}，**我希望** {{want}}，**以便** {{benefit}}。

**验收标准**：
{{acceptance_criteria}}

{{/each}}

---

## 三、功能范围

### 3.1 包含（In Scope）

{{in_scope}}

### 3.2 不包含（Out of Scope）

{{out_of_scope}}

---

## 四、功能详细设计

{{feature_details}}

---

## 五、非功能需求

{{#if non_functional}}
{{non_functional}}
{{/if}}

---

## 六、里程碑与排期

{{#if milestones}}
| 里程碑 | 目标日期 | 说明 |
|--------|----------|------|
{{#each milestones}}
| {{name}} | {{date}} | {{description}} |
{{/each}}
{{/if}}

---

## 七、风险与依赖

{{#if risks}}
{{risks}}
{{/if}}

---

## 八、附录

{{#if appendix}}
{{appendix}}
{{/if}}
```

### 6.2 模板渲染流程

```
Skill 触发
  │
  ├─ 1. 通过对话收集变量值
  │
  ├─ 2. Read tool 读取模板文件
  │     (templates/feishu/prd.md)
  │
  ├─ 3. Agent 在上下文中执行变量替换
  │     (Claude 自身即可完成 Mustache 风格替换)
  │
  ├─ 4. 将渲染后内容写入临时文件
  │     (Write tool -> output/temp-xxx.md)
  │
  └─ 5. 可选：调用 Playwright 脚本发布到飞书
        (Bash tool -> node scripts/feishu-create-doc.mjs)
```

**设计决策**：模板渲染由 Claude Agent 直接完成（读取模板 + 替换变量），无需额外的模板引擎脚本。原因：

1. Claude 天然擅长文本处理和变量替换
2. 减少一层脚本调用的复杂度
3. Agent 可以智能处理模板中的条件和循环逻辑
4. 渲染结果可直接展示给用户确认后再发布

### 6.3 模板清单

| 类别 | 模板文件 | 用途 |
|------|----------|------|
| 飞书 | `feishu/prd.md` | 产品需求文档 |
| 飞书 | `feishu/tech-design.md` | 技术设计文档 |
| 飞书 | `feishu/weekly-report.md` | 周报/月报 |
| 飞书 | `feishu/meeting-notes.md` | 会议纪要 |
| 飞书 | `feishu/requirement-spec.md` | 需求规格说明 |
| 飞书 | `feishu/arch-review.md` | 架构评审记录 |
| 架构 | `arch/adr-template.md` | 架构决策记录 |
| 架构 | `arch/c4-model.md` | C4 模型文档 |
| 架构 | `arch/tech-selection.md` | 技术选型报告 |
| 代码 | `code/react-component.tsx.tpl` | React 组件 |
| 代码 | `code/vue-component.vue.tpl` | Vue 组件 |
| 代码 | `code/api-controller.ts.tpl` | Node.js API 控制器 |
| 代码 | `code/java-controller.java.tpl` | Java 控制器 |
| 代码 | `code/unit-test.test.ts.tpl` | 单元测试 |

---

## 七、配置管理

### 7.1 对话式配置

用户无需手动编辑 JSON 文件，通过自然语言对话完成配置：

```
用户: "配置飞书"
Agent: 请提供以下信息：
  1. 飞书默认文件夹 ID（可从文件夹 URL 获取）
  2. 知识库 Space ID（可选）
  3. 你的名字（用于文档作者签名）

用户: "文件夹 ID 是 fldcnXXXX，我叫张三"
Agent: 已保存配置到 .work-helper.json
```

### 7.2 配置存储

两层配置，优先级从高到低：

```
1. 项目级：{project_root}/.work-helper.json  （团队共享配置）
2. 用户级：~/.claude/.work-helper.json        （个人配置）
```

### 7.3 配置结构

```jsonc
{
  // 飞书相关
  "feishu": {
    "defaultFolderId": "",           // 默认文档存放文件夹
    "defaultSpaceId": "",            // 默认知识库空间
    "baseUrl": "https://feishu.cn",  // 飞书域名
    "headless": true,                // 是否使用无头模式
    "timeout": 30000,                // 操作超时时间(ms)
    "retries": 3                     // 失败重试次数
  },

  // 用户信息
  "user": {
    "name": "",                      // 作者名（填入模板）
    "team": "",                      // 团队名
    "role": ""                       // 角色
  },

  // 开发相关
  "dev": {
    "frontendStack": "react",        // react | vue
    "backendStack": "node",          // node | java
    "packageManager": "pnpm",        // npm | yarn | pnpm
    "testFramework": "vitest",       // vitest | jest
    "cicd": "github-actions"         // github-actions | gitlab-ci
  },

  // 架构相关
  "arch": {
    "adrDir": "./docs/adr",          // ADR 文档目录
    "adrPrefix": "ADR-",             // ADR 编号前缀
    "diagramTool": "mermaid"         // mermaid | plantuml
  },

  // 输出相关
  "output": {
    "dir": "./output",               // 生成文件输出目录
    "keepLocalCopy": true            // 是否保留本地副本
  }
}
```

### 7.4 配置管理脚本

```javascript
// scripts/config-manager.mjs

import fs from 'fs/promises';
import path from 'path';
import os from 'os';

const PROJECT_CONFIG = path.join(process.cwd(), '.work-helper.json');
const USER_CONFIG = path.join(os.homedir(), '.claude', '.work-helper.json');

/**
 * 加载合并后的配置
 */
export async function loadConfig() {
  const defaults = getDefaultConfig();
  const userConfig = await readJsonSafe(USER_CONFIG);
  const projectConfig = await readJsonSafe(PROJECT_CONFIG);

  // 深度合并：defaults < userConfig < projectConfig
  return deepMerge(defaults, userConfig, projectConfig);
}

/**
 * 保存配置
 */
export async function saveConfig(config, scope = 'project') {
  const filePath = scope === 'user' ? USER_CONFIG : PROJECT_CONFIG;
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, JSON.stringify(config, null, 2));
}

/**
 * 获取单个配置项
 */
export async function getConfigValue(key) {
  const config = await loadConfig();
  return key.split('.').reduce((obj, k) => obj?.[k], config);
}

/**
 * 设置单个配置项
 */
export async function setConfigValue(key, value, scope = 'project') {
  const filePath = scope === 'user' ? USER_CONFIG : PROJECT_CONFIG;
  const config = await readJsonSafe(filePath);
  const keys = key.split('.');
  let obj = config;
  for (let i = 0; i < keys.length - 1; i++) {
    obj[keys[i]] = obj[keys[i]] || {};
    obj = obj[keys[i]];
  }
  obj[keys[keys.length - 1]] = value;
  await saveConfig(config, scope);
}

function getDefaultConfig() {
  return {
    feishu: {
      baseUrl: 'https://feishu.cn',
      headless: true,
      timeout: 30000,
      retries: 3,
    },
    user: { name: '', team: '', role: '' },
    dev: {
      frontendStack: 'react',
      backendStack: 'node',
      packageManager: 'pnpm',
      testFramework: 'vitest',
      cicd: 'github-actions',
    },
    arch: {
      adrDir: './docs/adr',
      adrPrefix: 'ADR-',
      diagramTool: 'mermaid',
    },
    output: {
      dir: './output',
      keepLocalCopy: true,
    },
  };
}

async function readJsonSafe(filePath) {
  try {
    const data = await fs.readFile(filePath, 'utf-8');
    return JSON.parse(data);
  } catch {
    return {};
  }
}

function deepMerge(...objects) {
  const result = {};
  for (const obj of objects) {
    for (const [key, value] of Object.entries(obj)) {
      if (value && typeof value === 'object' && !Array.isArray(value)) {
        result[key] = deepMerge(result[key] || {}, value);
      } else {
        result[key] = value;
      }
    }
  }
  return result;
}

// CLI 入口
const [,, command, ...rest] = process.argv;
if (command === 'get') {
  const value = await getConfigValue(rest[0]);
  console.log(JSON.stringify({ status: 'success', key: rest[0], value }));
} else if (command === 'set') {
  await setConfigValue(rest[0], rest[1], rest[2] || 'project');
  console.log(JSON.stringify({ status: 'success', key: rest[0], value: rest[1] }));
} else if (command === 'list') {
  const config = await loadConfig();
  console.log(JSON.stringify({ status: 'success', config }));
}
```

---

## 八、CLAUDE.md 项目指令设计

```markdown
# Work-Helper 项目指令

> 日常工作自动化插件：前后端开发 + 架构设计 + 飞书文档

## 插件概述

Work-Helper 是一个 Claude Code 本地插件，通过 Skills + Playwright 浏览器自动化，覆盖三大工作场景：
1. **飞书文档** - PRD、技术设计、周报、会议纪要（Playwright 自动操作飞书）
2. **前后端开发** - 脚手架、代码生成、API 设计、测试、部署
3. **架构设计** - 架构文档、技术选型、ADR、架构评审

## 飞书操作说明

本插件不使用飞书 API，而是通过 Playwright 浏览器自动化模拟用户操作飞书。

### 首次使用
用户需要先运行 `npm run feishu:login` 完成飞书登录（会打开浏览器窗口，用户手动登录）。
登录态保存在 `auth/storage-state.json`，有效期取决于飞书 session。

### 操作飞书
所有飞书操作通过以下方式完成：
```
Bash tool -> node scripts/feishu-xxx.mjs [参数]
```

脚本输出标准化 JSON 格式：
- 成功：`{ "status": "success", "operation": "xxx", "result": {...} }`
- 失败：`{ "status": "error", "error": "xxx", "screenshotPath": "xxx" }`

### 可用飞书脚本
| 脚本 | 功能 | 必填参数 |
|------|------|----------|
| `feishu-login.mjs` | 登录飞书 | 无（交互式） |
| `feishu-login.mjs --check` | 检查登录状态 | 无 |
| `feishu-create-doc.mjs` | 创建文档 | `--title`, `--content-file` |
| `feishu-read-doc.mjs` | 读取文档 | `--url` |
| `feishu-update-doc.mjs` | 更新文档 | `--url`, `--content-file` |
| `feishu-search-doc.mjs` | 搜索文档 | `--query` |
| `feishu-create-wiki.mjs` | 知识库创建 | `--title`, `--content-file`, `--space-id` |
| `feishu-create-sheet.mjs` | 创建表格 | `--title` |
| `feishu-update-sheet.mjs` | 更新表格 | `--url`, `--range`, `--data` |
| `feishu-read-sheet.mjs` | 读取表格 | `--url`, `--range` |

## 模板系统

模板位于 `templates/` 目录，使用 `{{variable}}` 语法。
渲染方式：Read tool 读取模板 -> Agent 替换变量 -> Write tool 写入输出文件。

## 配置

配置文件 `.work-helper.json`，支持通过对话设置：
- 说 "配置飞书" 设置飞书相关参数
- 说 "配置开发环境" 设置技术栈偏好

查看配置：`node scripts/config-manager.mjs list`
设置配置：`node scripts/config-manager.mjs set <key> <value>`

## 开发规范

- 前端技术栈：基于配置（React/Vue）
- 后端技术栈：基于配置（Node/Java）
- CI/CD：GitHub Actions
- 包管理器：基于配置（pnpm/npm/yarn）
```

---

## 九、架构决策记录

### ADR-001: Playwright 浏览器自动化 vs 飞书 API

**背景**：需要操作飞书文档，但无管理员权限，无法创建飞书应用获取 App ID/Secret。

**决策**：使用 Playwright 浏览器自动化模拟用户操作飞书。

**理由**：
- 无需任何飞书管理员权限或 API 凭证
- 利用用户现有的飞书登录态
- 可以操作飞书 UI 上所有可见功能
- Playwright 提供稳定的浏览器自动化能力

**代价**：
- 速度慢于 API 直接调用（需要渲染页面）
- 依赖飞书 UI 结构稳定（UI 更新可能导致选择器失效）
- 需要维护登录态（session 过期需重新登录）
- 无法执行后台批量操作

**缓解措施**：
- POM 模式集中管理选择器，UI 变更时只修改一处
- storageState 持久化减少登录频率
- 反检测脚本避免被识别为自动化工具
- 错误截图辅助快速定位选择器失效

### ADR-002: 纯 Skills 架构 vs MCP Server

**背景**：原设计使用 MCP Server 提供底层能力，Skills 编排调用。但实际场景下 Playwright 操作本质是命令行脚本执行。

**决策**：去除 MCP Server，采用纯 Skills + Bash tool 调用 Node.js 脚本的架构。

**理由**：
- Playwright 操作是进程级的（启动浏览器、操作页面、关闭），适合脚本执行
- 无需常驻进程（MCP Server 需要 stdio 通信）
- 部署简单（无需构建 MCP Server，无 esbuild 打包）
- 调试直观（直接运行脚本即可测试）

**代价**：
- 无法利用 MCP 的工具自动发现和 schema 校验
- 参数传递通过命令行参数而非结构化 JSON

### ADR-003: Agent 渲染模板 vs 独立模板引擎

**决策**：由 Claude Agent 直接完成模板变量替换，不使用独立模板引擎。

**理由**：
- Claude 天然擅长文本处理和模式替换
- 减少依赖和复杂度（无 Handlebars 等库）
- Agent 可以智能处理条件逻辑和循环
- 渲染结果可在上下文中直接展示和修改

**代价**：
- 消耗 Agent token
- 无法在 Agent 上下文外独立渲染（但可以用简单脚本兜底）

### ADR-004: 登录态方案 - storageState vs Cookies

**决策**：使用 Playwright 的 `context.storageState()` 持久化完整状态（cookies + localStorage + sessionStorage）。

**理由**：
- storageState 保存最完整的会话状态
- 飞书可能将 token 存在 localStorage 中（不仅仅是 cookies）
- Playwright 原生支持，一行代码恢复

---

## 十、安全考虑

### 10.1 敏感数据保护

| 数据 | 存储位置 | 保护措施 |
|------|----------|----------|
| 登录态 (storageState) | `auth/storage-state.json` | `.gitignore` 排除，不提交到仓库 |
| 飞书 cookies | `auth/cookies.json` | `.gitignore` 排除 |
| 用户配置 | `.work-helper.json` | 不含密码/密钥，可选择性提交 |
| 错误截图 | `output/screenshots/` | 可能包含敏感内容，`.gitignore` 排除 |

### 10.2 .gitignore 配置

```gitignore
# 认证文件
auth/
!auth/.gitignore

# 输出文件
output/
!output/.gitkeep

# 用户配置（可选提交）
.work-helper.json

# Playwright
playwright-report/
test-results/
```

### 10.3 团队使用安全

- 每个团队成员需要各自运行 `feishu:login` 建立自己的登录态
- `auth/` 目录不提交到 Git，每个成员本地维护
- 通过项目级 `.work-helper.json` 共享非敏感配置（文件夹 ID、技术栈等）
- 个人配置（作者名等）使用用户级配置 `~/.claude/.work-helper.json`

---

## 十一、实施路线图

### Phase 1: 基础骨架 + 登录态 (2-3 天)

| 任务 | 交付物 |
|------|--------|
| 项目初始化 (package.json, plugin.json, CLAUDE.md) | 可识别的插件骨架 |
| Playwright 基础层 (browser-manager, stealth, error-handler) | 浏览器管理核心 |
| 登录态管理 (feishu-login.mjs, storageState 持久化) | 可交互式登录并保存 |
| BasePage + FeishuDocPage POM | 文档操作页面对象 |
| feishu-create-doc.mjs + feishu-read-doc.mjs | 2 个核心脚本 |
| PRD 模板 + PRD Skill | 1 个端到端验证 Skill |
| 配置管理 (config-manager.mjs) | 对话式配置 |

**验收标准**：能通过对话触发 PRD Skill，生成 PRD 内容，并自动发布到飞书文档。

### Phase 2: 飞书核心扩展 (3-5 天)

| 任务 | 交付物 |
|------|--------|
| FeishuWikiPage + FeishuSheetPage POM | 知识库/表格页面对象 |
| 飞书脚本全集 (search, update, wiki, sheet) | 8 个飞书脚本 |
| 飞书类 Skills (tech-doc, weekly-report, meeting-notes, requirement) | 4 个 Skills |
| 飞书模板全集 | 6 个模板 |
| 选择器维护工具 (debug 模式) | 选择器验证脚本 |

### Phase 3: 开发 + 架构 Skills (3-5 天)

| 任务 | 交付物 |
|------|--------|
| 开发类 Skills (scaffold, api-design, component-dev, code-gen, test-gen, deploy) | 6 个 Skills |
| 架构类 Skills (arch-design, tech-select, adr, arch-review) | 4 个 Skills |
| 脚手架模板 (react-app, vue-app, node-api, java-spring) | 4 套模板 |
| 架构模板 (adr, c4-model, tech-selection) | 3 个模板 |
| 代码模板 (组件、控制器、测试) | 5 个模板 |

### Phase 4: 工作流 + 完善 (2-3 天)

| 任务 | 交付物 |
|------|--------|
| 工作流 Skills (daily-standup, sprint-plan, progress-update, retrospective) | 4 个 Skills |
| 测试套件 (Playwright 脚本测试 + 模板渲染测试) | tests/ |
| 错误恢复增强 (session 过期自动提示、弹窗自动关闭) | 稳定性提升 |
| 使用文档 | README.md |

---

## 十二、关键风险与缓解

| 风险 | 影响 | 概率 | 缓解措施 |
|------|------|------|----------|
| 飞书 UI 更新导致选择器失效 | 高 | 中 | POM 集中管理选择器 + 快速修复流程 |
| 登录态频繁过期 | 中 | 中 | storageState 持久化 + 清晰的重新登录提示 |
| 飞书检测到自动化操作 | 高 | 低 | stealth 模式 + 模拟真实用户行为（输入延迟等） |
| Playwright 在 headless 模式下行为差异 | 中 | 低 | 优先在 headed 模式下开发调试 |
| 飞书富文本编辑器输入复杂内容困难 | 中 | 中 | 降级为纯文本输入 + 用户手动调整格式 |
| 网络不稳定导致操作超时 | 中 | 低 | 自动重试 + 合理超时配置 |
