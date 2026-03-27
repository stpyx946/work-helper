/**
 * 分步诊断 Bitable Canvas 交互
 * 每步操作后截图，确认实际效果
 */
import { createBrowserContext, isLoginValid } from '../playwright/browser-manager.mjs';

const { browser, context } = await createBrowserContext({ user: 'default' });
try {
  const page = await context.newPage();
  if (!(await isLoginValid(page, 'default'))) throw new Error('登录态过期');

  await page.goto('https://my.feishu.cn/drive/home/', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(3000);

  // 打开最近的未命名多维表格
  const bitable = page.locator('text=未命名多维表格').first();
  await bitable.click();
  await page.waitForTimeout(5000);

  // 关闭弹窗
  try { const b = page.locator('button:has-text("知道了")').first(); if (await b.isVisible({timeout:2000})) await b.click(); } catch{}
  try { const b = page.locator('text=隐藏').first(); if (await b.isVisible({timeout:2000})) await b.click(); } catch{}
  await page.waitForTimeout(2000);

  // Step 1: 获取 canvas 位置
  const canvas = page.locator('canvas').first();
  const box = await canvas.boundingBox();
  console.log('Canvas bounds:', JSON.stringify(box));
  await page.screenshot({ path: 'output/diag-canvas-1-initial.png' });

  // Step 2: 单击列头位置 (box.x+150, box.y+15)
  await page.mouse.click(box.x + 150, box.y + 15);
  await page.waitForTimeout(1000);
  await page.screenshot({ path: 'output/diag-canvas-2-click-header.png' });

  // Step 3: 双击列头位置
  await page.mouse.dblclick(box.x + 150, box.y + 15);
  await page.waitForTimeout(1000);
  await page.screenshot({ path: 'output/diag-canvas-3-dblclick-header.png' });

  // Step 4: 按 Escape 关闭可能的编辑面板
  await page.keyboard.press('Escape');
  await page.waitForTimeout(500);

  // Step 5: 单击第一行第一列 (box.x+150, box.y+45)
  await page.mouse.click(box.x + 150, box.y + 45);
  await page.waitForTimeout(1000);
  await page.screenshot({ path: 'output/diag-canvas-4-click-cell.png' });

  // Step 6: 双击第一行第一列
  await page.mouse.dblclick(box.x + 150, box.y + 45);
  await page.waitForTimeout(1000);
  await page.screenshot({ path: 'output/diag-canvas-5-dblclick-cell.png' });

  // Step 7: 尝试输入文字
  await page.keyboard.type('测试数据', { delay: 30 });
  await page.waitForTimeout(1000);
  await page.screenshot({ path: 'output/diag-canvas-6-typed.png' });

  // Step 8: 检查是否有 DOM 编辑器出现
  const editorsInfo = await page.evaluate(() => {
    const editors = document.querySelectorAll('[contenteditable="true"], input:not([type="hidden"]), textarea');
    return [...editors].map(e => ({
      tag: e.tagName,
      type: e.type || '',
      class: e.className?.slice(0, 80),
      visible: e.offsetParent !== null,
      rect: e.getBoundingClientRect(),
      value: (e.value || e.textContent || '').slice(0, 50),
    }));
  });
  console.log('Editors on page:', JSON.stringify(editorsInfo, null, 2));

  // Step 9: 检查标题元素
  const titleInfo = await page.evaluate(() => {
    const possible = document.querySelectorAll('[class*="title"], [class*="note-title"], [class*="breadcrumb"]');
    return [...possible].slice(0, 10).map(e => ({
      tag: e.tagName,
      class: e.className?.slice(0, 80),
      text: e.textContent?.slice(0, 50),
      editable: e.contentEditable,
    }));
  });
  console.log('Title elements:', JSON.stringify(titleInfo, null, 2));

} finally {
  await browser.close();
}
