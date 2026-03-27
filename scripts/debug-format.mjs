import { createBrowserContext } from '../playwright/browser-manager.mjs';
import { dismissPopups } from '../playwright/selectors.mjs';
import fs from 'fs/promises';

const { browser, context } = await createBrowserContext({ user: 'default' });
const page = await context.newPage();

// 创建新文档
await page.goto('https://my.feishu.cn/drive/home/', { waitUntil: 'domcontentloaded', timeout: 30000 });
await page.waitForTimeout(5000);
await dismissPopups(page);

// 点击新建 -> 文档 -> 空白文档
await page.locator('text=新建文档开始协作').first().click();
await page.waitForTimeout(1500);
await page.locator('li.ud__menu-item:has-text("文档")').first().click();
await page.waitForTimeout(2000);
try {
  const btn = page.locator('button:has-text("我知道了")');
  if (await btn.isVisible({ timeout: 2000 })) await btn.click();
} catch {}

const newPagePromise = context.waitForEvent('page', { timeout: 15000 });
await page.locator('text=新建空白文档').first().click();
const docPage = await newPagePromise;
await docPage.waitForLoadState('domcontentloaded');
await docPage.waitForTimeout(3000);

await fs.mkdir('output', { recursive: true });

console.error('New doc URL:', docPage.url());

// ===== 测试1: 标题输入 =====
// 点击标题区域
const titleEl = docPage.locator('.zone-container.text-editor').first();
await titleEl.click();
await docPage.waitForTimeout(500);
await docPage.keyboard.type('内容格式化测试', { delay: 30 });
await docPage.keyboard.press('Enter');
await docPage.waitForTimeout(500);

// ===== 测试2: 飞书快捷键输入标题 =====
// 飞书中输入 "# " (空格) 会自动转换为一级标题
await docPage.keyboard.type('# 一级标题测试', { delay: 30 });
await docPage.keyboard.press('Enter');
await docPage.waitForTimeout(500);

await docPage.keyboard.type('这是正文内容。', { delay: 30 });
await docPage.keyboard.press('Enter');
await docPage.waitForTimeout(500);

await docPage.keyboard.type('## 二级标题测试', { delay: 30 });
await docPage.keyboard.press('Enter');
await docPage.waitForTimeout(500);

// ===== 测试3: 列表 =====
// 无序列表：输入 "- " 或 "* "
await docPage.keyboard.type('- 列表项一', { delay: 30 });
await docPage.keyboard.press('Enter');
await docPage.waitForTimeout(300);
await docPage.keyboard.type('列表项二', { delay: 30 });
await docPage.keyboard.press('Enter');
await docPage.waitForTimeout(300);
// 退出列表模式
await docPage.keyboard.press('Enter');
await docPage.waitForTimeout(300);

// ===== 测试4: 粘贴 HTML 表格 =====
await docPage.keyboard.type('## 表格测试', { delay: 30 });
await docPage.keyboard.press('Enter');
await docPage.waitForTimeout(500);

const tableHtml = `<table><thead><tr><th>姓名</th><th>角色</th><th>状态</th></tr></thead><tbody><tr><td>张三</td><td>开发</td><td>进行中</td></tr><tr><td>李四</td><td>测试</td><td>已完成</td></tr></tbody></table>`;

await docPage.evaluate(async (html) => {
  const blob = new Blob([html], { type: 'text/html' });
  const item = new ClipboardItem({ 'text/html': blob });
  await navigator.clipboard.write([item]);
}, tableHtml);
await docPage.keyboard.press('Control+V');
await docPage.waitForTimeout(2000);

await docPage.keyboard.press('Enter');
await docPage.waitForTimeout(300);

// ===== 测试5: Mermaid =====
await docPage.keyboard.type('## 流程图测试', { delay: 30 });
await docPage.keyboard.press('Enter');
await docPage.waitForTimeout(500);

// 使用 / 斜杠命令
await docPage.keyboard.type('/mermaid', { delay: 100 });
await docPage.waitForTimeout(1500);

// 截图看 /mermaid 命令菜单
await docPage.screenshot({ path: 'output/test-mermaid-menu.png' });

// 查找弹出的命令菜单项
const menuItems = await docPage.evaluate(() => {
  const items = [];
  document.querySelectorAll('[class*="menu-item"], [class*="slash"], [class*="command"], [role="option"], [role="menuitem"]').forEach(e => {
    const text = (e.textContent || '').trim().substring(0, 40);
    const rect = e.getBoundingClientRect();
    if (text && rect.width > 0 && rect.height > 0) items.push({ text, tag: e.tagName, cls: (e.className||'').toString().substring(0, 80), y: Math.round(rect.y) });
  });
  const seen = new Set();
  return items.filter(i => { if (seen.has(i.text)) return false; seen.add(i.text); return true; });
});
console.log('Slash command menu items:', JSON.stringify(menuItems, null, 2));

// 尝试按 Enter 选择第一个匹配项
await docPage.keyboard.press('Enter');
await docPage.waitForTimeout(2000);

await docPage.screenshot({ path: 'output/test-mermaid-after.png' });

// 最终截图
await docPage.waitForTimeout(1000);
await docPage.screenshot({ path: 'output/test-format-final.png', fullPage: true });
console.error('Done. Check output/test-format-final.png');

await browser.close();
