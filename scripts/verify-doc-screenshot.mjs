/**
 * 验证文档截图脚本 - 打开指定 URL 并在不同位置截图
 * node scripts/verify-doc-screenshot.mjs --user default --url "https://..." --prefix "v3"
 */
import { createBrowserContext, isLoginValid } from '../playwright/browser-manager.mjs';

const args = process.argv.slice(2);
const params = {};
for (let i = 0; i < args.length; i += 2) {
  const key = args[i].replace(/^--/, '').replace(/-([a-z])/g, (_, c) => c.toUpperCase());
  params[key] = args[i + 1];
}

const user = params.user || 'default';
const url = params.url;
const prefix = params.prefix || 'verify';

if (!url) { console.error('缺少 --url'); process.exit(1); }

const { browser, context } = await createBrowserContext({ user });
try {
  const page = await context.newPage();
  if (!(await isLoginValid(page, user))) {
    throw new Error('登录态过期');
  }

  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(5000);

  // 顶部截图
  await page.screenshot({ path: `output/${prefix}-top.png`, fullPage: false });

  // 滚动到底部，分段截图
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  const viewH = await page.evaluate(() => window.innerHeight);
  let pos = viewH;
  let idx = 1;
  while (pos < height) {
    await page.evaluate(y => window.scrollTo(0, y), pos);
    await page.waitForTimeout(1000);
    await page.screenshot({ path: `output/${prefix}-scroll${idx}.png`, fullPage: false });
    pos += viewH;
    idx++;
  }

  // 最底部截图
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForTimeout(1000);
  await page.screenshot({ path: `output/${prefix}-bottom.png`, fullPage: false });

  console.log(JSON.stringify({ success: true, screenshots: idx + 1 }));
} finally {
  await browser.close();
}
