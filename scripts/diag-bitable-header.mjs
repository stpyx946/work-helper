/**
 * 诊断脚本：探测多维表格列头的实际 DOM 结构
 */
import { createBrowserContext, isLoginValid } from '../playwright/browser-manager.mjs';
import { dismissPopups } from '../playwright/selectors.mjs';

const user = process.argv[2] || 'default';
const { browser, context } = await createBrowserContext({ user });

try {
  const page = await context.newPage();
  if (!(await isLoginValid(page, user))) throw new Error('登录态过期');

  // 打开最近创建的多维表格
  await page.goto('https://my.feishu.cn/drive/home/', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(3000);

  // 找到并打开最近的多维表格
  const bitable = page.locator('text=未命名多维表格').first();
  await bitable.waitFor({ state: 'visible', timeout: 10000 });
  await bitable.click();
  await page.waitForTimeout(5000);

  // 关闭弹窗
  await dismissPopups(page);
  try {
    const knowBtn = page.locator('button:has-text("知道了")').first();
    if (await knowBtn.isVisible({ timeout: 2000 })) await knowBtn.click();
  } catch {}
  try {
    const hideBtn = page.locator('text=隐藏').first();
    if (await hideBtn.isVisible({ timeout: 2000 })) await hideBtn.click();
  } catch {}
  await page.waitForTimeout(2000);

  // 探测列头区域的 DOM 结构
  const headerInfo = await page.evaluate(() => {
    const results = [];

    // 1. 查找所有包含"文本"文字的元素
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const textNodes = [];
    while (walker.nextNode()) {
      if (walker.currentNode.textContent.includes('文本')) {
        const el = walker.currentNode.parentElement;
        textNodes.push({
          text: walker.currentNode.textContent.trim(),
          tag: el.tagName,
          className: el.className,
          id: el.id,
          parentTag: el.parentElement?.tagName,
          parentClass: el.parentElement?.className?.slice(0, 100),
          grandParentClass: el.parentElement?.parentElement?.className?.slice(0, 100),
          visible: el.offsetParent !== null,
          rect: el.getBoundingClientRect(),
        });
      }
    }
    results.push({ type: 'text_nodes_with_文本', data: textNodes });

    // 2. 查找行号"1"附近的元素
    const row1Nodes = [];
    const walker2 = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker2.nextNode()) {
      if (walker2.currentNode.textContent.trim() === '1') {
        const el = walker2.currentNode.parentElement;
        const rect = el.getBoundingClientRect();
        if (rect.y > 100 && rect.y < 300) { // 大致在表格区域
          row1Nodes.push({
            text: '1',
            tag: el.tagName,
            className: el.className,
            rect,
            visible: el.offsetParent !== null,
          });
        }
      }
    }
    results.push({ type: 'row1_nodes', data: row1Nodes });

    // 3. 查找 header 区域的元素（检查常见 class 前缀）
    const headerPrefixes = ['field', 'header', 'column', 'grid-header', 'bi-'];
    const headerElements = [];
    for (const prefix of headerPrefixes) {
      const els = document.querySelectorAll(`[class*="${prefix}"]`);
      for (const el of els) {
        const rect = el.getBoundingClientRect();
        if (rect.y > 100 && rect.y < 200 && rect.height > 10 && rect.height < 60) {
          headerElements.push({
            tag: el.tagName,
            className: el.className.slice(0, 120),
            rect: { x: Math.round(rect.x), y: Math.round(rect.y), w: Math.round(rect.width), h: Math.round(rect.height) },
            text: el.textContent?.slice(0, 30),
          });
        }
      }
    }
    results.push({ type: 'header_area_elements', data: headerElements });

    return results;
  });

  console.log(JSON.stringify(headerInfo, null, 2));
} finally {
  await browser.close();
}
