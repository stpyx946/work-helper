# Playwright 自动化操作飞书 (feishu.cn) 可行性分析报告

## 1. feishu.cn 前端技术栈

### 1.1 整体架构

飞书 Web 端是一个基于 **React** 框架的单页应用 (SPA)，采用字节跳动内部组件库体系（Semi Design 相关）。

| 组件 | 技术方案 | 说明 |
|------|---------|------|
| 文档编辑器 (Docs) | DOM + contenteditable (L1 级编辑器) | 基于浏览器原生 DOM 渲染，自定义数据模型 |
| 电子表格 (Sheets) | Canvas 自绘渲染引擎 | 参考 SpreadJS 原理自研 |
| 多维表格 (Bitable) | Canvas + Flutter Widget 体系 | 自研 Widget 渲染引擎，支持 Flex 布局 |
| 服务端 | Tengine (Nginx 变体) | Web 服务器 |
| 协同编辑 | OT (Operational Transformation) | 多人实时协作算法 |

### 1.2 DOM 结构特点

- **文档编辑器**：使用 `contenteditable` 属性的 DOM 元素，内部通过零宽字符 (`U+200B`) 辅助光标定位
- **CSS 类名**：字节跳动项目普遍使用 CSS Modules 或类似方案，类名含哈希后缀（如 `.docx-editor_abc123`），**选择器不稳定**
- **SPA 路由**：页面切换不刷新，DOM 动态加载，需要等待元素就绪
- **动态渲染**：文档内容按需加载（滚动时才渲染可见区域），长文档需要滚动触发加载

### 1.3 对 Playwright 自动化的影响

- 哈希类名导致 CSS 选择器不可靠，需优先使用 `text`、`role`、`data-*` 属性选择器
- SPA 路由需要使用 `waitForURL` / `waitForSelector` 而非页面加载事件
- 动态加载内容需要模拟滚动以触发渲染
- Canvas 渲染的表格组件无法通过 DOM 选择器操作

---

## 2. 登录方式分析

### 2.1 飞书支持的登录方式

| 登录方式 | 自动化难度 | 说明 |
|---------|-----------|------|
| 账号密码登录 | 中等 | 需输入手机号/邮箱 + 密码，可能触发验证码 |
| 手机验证码 | 极高 | 需要接收短信，自动化几乎不可行 |
| 二维码扫码 | 高 | 需要手机飞书 App 扫码，无法纯自动化 |
| SSO/SAML | 视企业配置 | 跳转到企业 IdP，流程各异 |
| OAuth 2.0 (开放平台) | 低 | API Token 方式，适合服务端调用 |

### 2.2 推荐的自动化登录方案

**首选方案：手动登录 + 保存 storageState**

```typescript
// 步骤 1：首次手动登录并保存状态
const context = await browser.newContext();
const page = await context.newPage();
await page.goto('https://feishu.cn');
// 用户手动完成登录...
await page.waitForURL('**/messenger/**'); // 等待登录成功
await context.storageState({ path: 'feishu-auth.json' });

// 步骤 2：后续使用保存的状态免登录
const authedContext = await browser.newContext({
  storageState: 'feishu-auth.json'
});
```

**关键注意事项：**
- Cookie 有效期有限（通常 7-30 天），过期需重新登录
- 建议检测登录状态：访问页面后检查是否被重定向到登录页
- 可使用 `launch_persistent_context` 保持浏览器配置文件持久化

---

## 3. 飞书文档编辑器深度分析

### 3.1 编辑器类型

飞书文档 (Docs) 采用 **L1 级富文本编辑器**：

- **渲染层**：基于浏览器 DOM + `contenteditable`
- **数据层**：自定义文档模型（Model），所有 View 与 Model 一一对应
- **控制层**：拦截所有可能修改 DOM 的事件，通过自定义 Controller 处理
- **协同层**：OT 算法保证多人编辑一致性

与 Google Docs (L2 级 Canvas 自绘) 不同，飞书文档仍依赖浏览器布局引擎，这对 Playwright 来说是一个**有利条件**——DOM 元素可被选择和操作。

### 3.2 Markdown 内容输入

飞书文档**原生支持 Markdown 快捷语法**：

| Markdown 语法 | 飞书支持 | 输入方式 |
|---------------|---------|---------|
| `# 标题` | 支持 (1-9 级) | 输入 `# ` + 空格自动转换 |
| `- 列表` / `* 列表` | 支持 | 输入后空格自动转换 |
| `1. 有序列表` | 支持 | 输入后空格自动转换 |
| `> 引用` | 支持 | 输入后空格自动转换 |
| `**粗体**` | 支持 | 输入后空格自动转换 |
| `*斜体*` | 支持 | 输入后空格自动转换 |
| `` `代码` `` | 支持 | 自动转换 |
| ` ``` 代码块` | 支持 | 输入后空格创建代码块 |
| `---` 分割线 | 支持 | 自动转换 |
| `[] 待办` | 支持 | 输入后空格自动转换 |
| `$$公式$$` | 支持 | 自动转换 |

### 3.3 剪贴板粘贴可行性

**关键发现**：飞书文档的 `contenteditable` 编辑器会拦截 `paste` 事件，对粘贴内容进行自定义处理。

| 粘贴方式 | 可行性 | 说明 |
|---------|--------|------|
| 粘贴纯文本 | 可行 | 通过 Clipboard API 写入 `text/plain` |
| 粘贴 HTML 富文本 | 部分可行 | 飞书会解析 HTML 并转换为内部格式 |
| 粘贴 Markdown 原文 | 不直接支持 | 粘贴后显示为纯文本，不会自动格式化 |
| 逐行输入 Markdown 语法 | 可行 | 利用飞书原生 Markdown 快捷键自动转换 |

**推荐策略**：

1. **方案 A（首选）**：将 Markdown 转换为 HTML，通过剪贴板以 `text/html` 格式粘贴
   ```typescript
   // 使用 Playwright 的 clipboard API 注入 HTML
   await page.evaluate(async (html) => {
     const clipboardItem = new ClipboardItem({
       'text/html': new Blob([html], { type: 'text/html' }),
       'text/plain': new Blob([plainText], { type: 'text/plain' })
     });
     await navigator.clipboard.write([clipboardItem]);
   }, convertedHtml);
   await page.keyboard.press('Control+V');
   ```

2. **方案 B（稳妥）**：逐行模拟 Markdown 语法输入，利用飞书原生转换
   ```typescript
   // 输入标题
   await page.keyboard.type('# '); // 触发飞书 Markdown 转换
   await page.keyboard.type('文档标题');
   await page.keyboard.press('Enter');
   ```

3. **方案 C（最可靠但最慢）**：使用飞书开放平台 API 直接创建文档内容块

### 3.4 图片/文件插入

| 操作 | Playwright 可行性 | 说明 |
|------|-------------------|------|
| 上传本地图片 | 可行 | 通过 `input[type=file]` 或拖拽上传 |
| 粘贴剪贴板图片 | 可行 | 模拟 Ctrl+V 粘贴图片数据 |
| 上传附件 | 可行 | 触发上传按钮后设置文件 |
| 插入在线图片 URL | 较困难 | 需要通过菜单交互插入 |

---

## 4. 已知挑战和风险

### 4.1 反自动化检测

| 风险项 | 严重程度 | 详细说明 |
|--------|---------|---------|
| `navigator.webdriver` 检测 | 中 | Playwright 默认设置该属性为 true，可被 JS 检测 |
| 浏览器指纹检测 | 中 | 自动化浏览器的 UserAgent、插件列表等特征可能异常 |
| 行为分析 | 低-中 | 过快的输入速度、缺少鼠标移动等可能触发检测 |
| CDP 特征检测 | 低 | Chrome DevTools Protocol 连接可被检测 |

**缓解措施**：

```typescript
// 1. 隐藏 webdriver 标识
const context = await browser.newContext({
  // Playwright 相比 Selenium 天生更难被检测
});

// 2. 注入 stealth 脚本
await page.addInitScript(() => {
  Object.defineProperty(navigator, 'webdriver', { get: () => undefined });
});

// 3. 模拟真实用户行为
await page.keyboard.type('内容', { delay: 50 }); // 添加输入延迟
await page.mouse.move(100, 200); // 模拟鼠标移动
await page.waitForTimeout(Math.random() * 1000 + 500); // 随机等待
```

**重要说明**：飞书作为企业内部工具，其反爬虫/反自动化检测强度通常低于电商、社交等面向公众的平台。目前搜索未发现飞书有严格的 WebDriver 检测机制，但不排除未来增加。

### 4.2 选择器稳定性

| 问题 | 影响 | 解决方案 |
|------|------|---------|
| CSS Modules 哈希类名 | 选择器频繁失效 | 使用 `text=`、`role=`、`[data-*]` 选择器 |
| React 组件更新 | DOM 结构变化 | 建立 POM 抽象层，集中管理选择器 |
| 版本更新 | 整体 DOM 重构 | 定期维护 + 选择器自动检测脚本 |

**推荐选择器优先级**：
1. `data-testid` / `data-*` 属性（最稳定，但飞书不一定暴露）
2. `role` 属性 (ARIA roles)
3. `text` 内容匹配
4. 相对定位 (`near`, `above`, `below`)
5. CSS 选择器（最后手段）

### 4.3 复杂交互

| 交互类型 | 难度 | 说明 |
|---------|------|------|
| 拖拽操作 | 高 | 文档块拖拽排序，需精确坐标计算 |
| 右键菜单 | 中 | 飞书自定义右键菜单，需模拟 contextmenu 事件 |
| 弹窗/对话框 | 中 | 模态弹窗可通过等待 + 选择器处理 |
| 下拉菜单 | 中 | 需要正确的点击位置和等待时机 |
| 键盘快捷键 | 低 | Playwright 原生支持键盘组合键 |
| @提及 / / 命令 | 中 | 需要输入触发字符后等待下拉列表 |

### 4.4 性能与速度

- Playwright 启动浏览器 + 加载飞书页面：约 5-15 秒
- 飞书 SPA 初始加载较重（大量 JS Bundle）
- 长文档操作需要等待动态加载完成
- 建议使用 `headed` 模式调试，`headless` 模式运行

---

## 5. 社区实践

### 5.1 已有开源项目

| 项目 | 类型 | 说明 |
|------|------|------|
| [feishu-docx](https://github.com/leemysw/feishu-docx) | API 工具 | Python 工具，通过开放平台 API 导出/写入飞书文档，支持 Markdown 双向转换 |
| [feishu2md](https://github.com/Wsine/feishu2md) | 导出工具 | 飞书文档导出为 Markdown |
| [feishu-openai](https://github.com/ConnectAI-E/feishu-openai) | AI 集成 | 飞书 + GPT 智能对话机器人 |
| [LarkAgentX](https://github.com/cv-cat/LarkAgentX) | AI Agent | 飞书 AI Agent 框架 |
| [lark-openapi-mcp](https://github.com/larksuite/lark-openapi-mcp) | MCP 服务 | 飞书官方 OpenAPI MCP 工具 |
| [Feishu Doc Markdown Scraper](https://greasyfork.org/en/scripts/497029) | 油猴脚本 | 浏览器端将飞书文档内容复制为 Markdown |
| 影刀 RPA + 飞书 | RPA 方案 | 使用影刀 RPA 工具操作飞书完成自动化办公 |

### 5.2 关键发现

- **没有发现**专门使用 Playwright/Puppeteer/Selenium 操作飞书 Web 端的成熟开源项目
- 社区主要通过**飞书开放平台 API** 而非浏览器自动化来实现自动化需求
- RPA 工具（影刀）有飞书操作的实践案例，但属于商业方案
- `feishu-docx` 项目证明了通过 API 进行文档读写的可行性

---

## 6. 功能边界评估

### 6.1 可行（高置信度）

以下操作通过 Playwright 实现的可行性高：

- 页面导航（打开文档、切换页面、进入文件夹）
- 读取文档内容（获取 DOM 文本）
- 简单文本输入（在编辑器中输入纯文本）
- Markdown 语法逐行输入（利用飞书原生快捷键转换）
- 键盘快捷键操作（Ctrl+B 加粗、Ctrl+I 斜体等）
- 文件上传（通过 `input[type=file]` 元素）
- 截图和页面快照
- Cookie/storageState 保存和加载
- 基本的 UI 交互（点击按钮、填写表单）

### 6.2 困难（中等风险）

以下操作可实现但需要较多调试和维护：

- HTML 富文本粘贴到编辑器（依赖飞书的粘贴解析逻辑）
- 复杂格式操作（表格创建和编辑、代码块语言选择）
- 文档块的拖拽排序
- @提及人员、/ 命令菜单交互
- 评论和批注操作
- 多标签页 / 多文档切换
- 处理飞书的通知弹窗和引导提示
- 长文档的滚动加载和操作

### 6.3 不可行 / 极高风险

以下操作不建议通过 Playwright 实现：

- Canvas 渲染的电子表格单元格级操作（DOM 不可选择）
- Canvas 渲染的多维表格 (Bitable) 精确操作
- 实时协同编辑场景下的可靠操作（OT 冲突）
- 绕过文档权限控制（可能违反服务条款）
- 音视频会议操作（WebRTC 流媒体）
- 需要手机验证的操作（二次验证、敏感操作确认）

---

## 7. 降级策略

### 7.1 Playwright 操作失败时

```
主路径: Playwright 自动化操作飞书文档
  |
  ├─ 成功 → 完成
  |
  └─ 失败 → 降级路径 1: 飞书开放平台 API
              |
              ├─ 成功 → 完成
              |
              └─ 失败 → 降级路径 2: 生成本地文件
                          |
                          ├─ 生成 Markdown 文件
                          ├─ 生成 HTML 文件（格式更丰富）
                          └─ 提示用户手动复制粘贴到飞书
```

### 7.2 选择器失效时

```typescript
// 选择器 Fallback 链
async function findElement(page: Page) {
  // 优先级 1: data 属性
  let el = page.locator('[data-testid="doc-title"]');
  if (await el.count() > 0) return el;

  // 优先级 2: ARIA role
  el = page.getByRole('heading', { level: 1 });
  if (await el.count() > 0) return el;

  // 优先级 3: 文本内容
  el = page.getByText('文档标题');
  if (await el.count() > 0) return el;

  // 优先级 4: 相对位置
  el = page.locator('.doc-editor >> nth=0');
  if (await el.count() > 0) return el;

  throw new Error('无法找到目标元素，可能页面结构已更新');
}
```

### 7.3 登录态过期时

```typescript
async function ensureLoggedIn(page: Page): Promise<boolean> {
  await page.goto('https://feishu.cn/messenger/');

  // 检测是否被重定向到登录页
  const url = page.url();
  if (url.includes('/accounts/') || url.includes('/login')) {
    // 登录态已过期
    console.log('登录态过期，请重新登录');
    // 选项 1: 提示用户手动登录
    // 选项 2: 尝试自动刷新 token
    // 选项 3: 使用备份的 storageState
    return false;
  }
  return true;
}
```

---

## 8. 推荐方案

### 8.1 整体架构建议

采用 **"API 优先 + Playwright 补充"** 的混合策略：

```
                    ┌─────────────────────┐
                    │   Work Helper CLI    │
                    └──────────┬──────────┘
                               │
                    ┌──────────▼──────────┐
                    │    内容生成层        │
                    │  (Markdown/HTML)     │
                    └──────────┬──────────┘
                               │
              ┌────────────────┼────────────────┐
              │                │                │
     ┌────────▼───────┐ ┌─────▼──────┐ ┌───────▼───────┐
     │ 飞书开放平台 API│ │ Playwright │ │  本地文件输出  │
     │  (首选通道)     │ │ (补充通道) │ │  (降级通道)    │
     └────────────────┘ └────────────┘ └───────────────┘
```

### 8.2 飞书开放平台 API (首选)

- 使用 `@larksuiteoapi/node-sdk` (Node.js) 或 `feishu-docx` (Python)
- 通过 API 创建文档、添加内容块（标题、段落、列表、代码块、表格等）
- 支持的块类型完整：text、heading、bullet list、ordered list、code、to-do、table、image、callout、divider、quote 等
- **优势**：稳定、不受 UI 变化影响、无需处理登录态（使用 App Token）
- **限制**：部分块类型不支持创建（mind note、task、diagram）；API 有频率限制

### 8.3 Playwright 自动化 (补充)

适用于 API 无法覆盖的场景：

1. **剪贴板粘贴策略**：
   - 将 Markdown 转为 HTML，通过 `text/html` 格式粘贴
   - 飞书编辑器会解析 HTML 并转换为内部富文本格式
   - 这是最高效的 Playwright 内容写入方式

2. **逐行 Markdown 输入策略**：
   - 利用飞书原生 Markdown 快捷语法
   - 逐行输入，每行以对应的 Markdown 前缀触发格式转换
   - 速度较慢但格式准确

3. **页面对象模型 (POM)**：
   ```typescript
   // 建议的 POM 结构
   class FeishuDocPage {
     constructor(private page: Page) {}

     // 使用多级 fallback 选择器
     get editor() { return this.page.locator('[contenteditable="true"]').first(); }
     get title() { return this.page.getByRole('heading', { level: 1 }).first(); }

     async typeMarkdown(line: string) { /* ... */ }
     async pasteHtml(html: string) { /* ... */ }
     async waitForEditorReady() { /* ... */ }
   }
   ```

4. **操作录制作为开发辅助**：
   - 使用 `npx playwright codegen feishu.cn` 录制操作生成初始代码
   - 手动优化选择器和等待逻辑
   - 不建议直接使用录制代码作为生产代码

### 8.4 反检测配置

```typescript
// 推荐的浏览器启动配置
const browser = await chromium.launch({
  headless: false, // 飞书操作建议使用有头模式
  args: [
    '--disable-blink-features=AutomationControlled',
  ]
});

const context = await browser.newContext({
  storageState: 'feishu-auth.json',
  userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36...',
  viewport: { width: 1920, height: 1080 },
  locale: 'zh-CN',
});

// 注入反检测脚本
await context.addInitScript(() => {
  Object.defineProperty(navigator, 'webdriver', { get: () => undefined });
  // 删除 Playwright 注入的属性
  delete (window as any).__playwright;
  delete (window as any).__pw_manual;
});
```

### 8.5 输入行为模拟

```typescript
// 模拟真实用户的输入行为
async function humanLikeType(page: Page, text: string) {
  for (const char of text) {
    await page.keyboard.type(char, { delay: 30 + Math.random() * 70 });
    // 偶尔添加较长停顿（模拟思考）
    if (Math.random() < 0.05) {
      await page.waitForTimeout(200 + Math.random() * 300);
    }
  }
}
```

---

## 9. 风险矩阵总结

| 风险 | 概率 | 影响 | 缓解措施 |
|------|------|------|---------|
| 飞书 UI 更新导致选择器失效 | 高 | 中 | POM 模式 + 多级 fallback 选择器 |
| 登录态过期 | 高 | 低 | 自动检测 + 提示重新登录 |
| 反自动化检测 | 低-中 | 高 | stealth 配置 + 行为模拟 |
| 粘贴格式丢失 | 中 | 中 | HTML 粘贴 + 格式验证 |
| Canvas 组件不可操作 | 确定 | 中 | 使用 API 替代或规避 |
| 协同编辑冲突 | 低 | 高 | 确保单人编辑场景 |
| 飞书服务条款限制 | 低 | 高 | 仅操作自己有权限的文档 |

---

## 10. 结论与建议

### 最终建议

1. **文档内容写入**：优先使用飞书开放平台 API（通过 `feishu-docx` 或官方 SDK），API 覆盖了绝大多数文档创建需求，稳定可靠
2. **Playwright 作为补充**：用于 API 无法覆盖的场景（如特定 UI 交互、页面截图、用户界面操作模拟）
3. **降级到本地文件**：当 API 和 Playwright 都不可用时，生成 Markdown/HTML 文件供用户手动粘贴
4. **登录管理**：手动登录一次 + storageState 持久化，定期检查登录态
5. **选择器策略**：POM 模式 + role/text 优先 + 多级 fallback
6. **维护成本**：飞书 UI 频繁更新，Playwright 方案需要持续维护，API 方案更具长期稳定性

### Playwright 可行性评分

| 维度 | 评分 (1-5) | 说明 |
|------|-----------|------|
| 技术可行性 | 4/5 | DOM-based 编辑器对 Playwright 友好 |
| 实施难度 | 3/5 | 需要处理 SPA、动态加载、选择器等问题 |
| 维护成本 | 2/5 | UI 更新频繁，选择器需持续维护 |
| 可靠性 | 3/5 | 基本操作可靠，复杂操作存在不确定性 |
| 综合推荐度 | 3/5 | 建议 API 优先，Playwright 补充 |
