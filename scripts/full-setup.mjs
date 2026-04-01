#!/usr/bin/env node
/**
 * 全量执行：创建 3D模型站项目多维表格
 *
 * 这是 bitable-manager.mjs --action full-setup --template 3d-model-site 的快捷入口。
 *
 * 用法:
 *   node scripts/full-setup.mjs [--url <existing_bitable_url>]
 *
 * 如果提供 --url，则在已有多维表格上操作；否则创建新表格。
 */
import { spawn } from 'child_process';
import { dirname, resolve } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const managerScript = resolve(__dirname, 'bitable-manager.mjs');

// 转发参数
const args = ['--action', 'full-setup', '--template', '3d-model-site'];

// 透传 --url 和 --user 参数
const userArgs = process.argv.slice(2);
for (let i = 0; i < userArgs.length; i++) {
  if ((userArgs[i] === '--url' || userArgs[i] === '--user') && i + 1 < userArgs.length) {
    args.push(userArgs[i], userArgs[++i]);
  }
}

const child = spawn('node', [managerScript, ...args], {
  stdio: 'inherit',
  env: process.env,
});

child.on('exit', (code) => process.exit(code ?? 0));
