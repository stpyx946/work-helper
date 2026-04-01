#!/usr/bin/env node
/**
 * 飞书多维表格标题重命名脚本
 *
 * 用法:
 *   node scripts/rename-bitable-title.mjs --url <bitable_url> --title <new_title> [--user <user>]
 *
 * 参数:
 *   --url <url>       多维表格 URL（必填）
 *   --title <title>   新标题（必填）
 *   --user <user>     飞书用户标识（默认 default）
 *
 * 示例:
 *   node scripts/rename-bitable-title.mjs --url "https://..." --title "项目管理表格"
 */

import { createBrowserContext, isLoginValid } from '../playwright/browser-manager.mjs';
import { FeishuBitablePage } from '../playwright/pages/feishu-bitable-page.mjs';

// ===== 参数解析 =====

function parseArgs() {
  const args = process.argv.slice(2);
  const params = {};

  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--help' || args[i] === '-h') {
      params.help = true;
      continue;
    }
    if (args[i].startsWith('--') && i + 1 < args.length) {
      const key = args[i].replace(/^--/, '').replace(/-([a-z])/g, (_, c) => c.toUpperCase());
      params[key] = args[++i];
    }
  }
  return params;
}

function showHelp() {
  console.log(`
飞书多维表格标题重命名脚本

用法: node scripts/rename-bitable-title.mjs --url <url> --title <title> [--user <user>]

参数:
  --url <url>       多维表格 URL（必填）
  --title <title>   新标题（必填）
  --user <user>     飞书用户标识（默认 default）

示例:
  node scripts/rename-bitable-title.mjs --url "https://..." --title "项目管理表格"
  `.trim());
}

// ===== 主流程 =====

const params = parseArgs();

if (params.help) {
  showHelp();
  process.exit(0);
}

if (!params.url) {
  console.error('Error: --url 参数必填。使用 --help 查看帮助。');
  process.exit(1);
}

if (!params.title) {
  console.error('Error: --title 参数必填。使用 --help 查看帮助。');
  process.exit(1);
}

const user = params.user || 'default';
const { browser, context } = await createBrowserContext({ user, headed: true });

try {
  const page = await context.newPage();

  // 检查登录态
  if (!(await isLoginValid(page, user))) {
    throw new Error(`登录态已过期，请运行: node scripts/feishu-login.mjs ${user}`);
  }

  const bp = new FeishuBitablePage(page, user);

  console.log(`Opening bitable: ${params.url}`);
  await bp.openBitable(params.url);

  console.log('Waiting for page to stabilize...');
  await page.waitForTimeout(1000);

  console.log(`Setting title to: "${params.title}"`);
  await bp.setTitle(params.title);

  console.log('Taking screenshot...');
  await page.screenshot({ path: 'output/rename-title.png', fullPage: true });

  console.log('Waiting for user to see the result...');
  await page.waitForTimeout(3000);

  console.log('Title rename completed successfully!');
} catch (error) {
  console.error('Error:', error.message);
  process.exit(1);
} finally {
  await browser.close();
}