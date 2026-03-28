/**
 * 项目管理看板入口脚本
 *
 * 使用方式：
 *   # 初始化项目看板（创建多维表格）
 *   node scripts/feishu-project-board.mjs --user default --action init --title "XX项目看板"
 *
 *   # 添加任务到已有看板
 *   node scripts/feishu-project-board.mjs --user default --action add-task --url "https://..." --data '{"任务名称":"新任务","负责人":"张三","状态":"待开始"}'
 *
 *   # 添加多个任务（从文件）
 *   node scripts/feishu-project-board.mjs --user default --action add-task --url "https://..." --data-file "./tasks.json"
 *
 *   # 更新单元格
 *   node scripts/feishu-project-board.mjs --user default --action update-cell --url "https://..." --row 0 --col 2 --value "已完成"
 */

import { createBrowserContext, isLoginValid, wrapFeishuOperation } from '../playwright/browser-manager.mjs';
import { FeishuBitablePage } from '../playwright/pages/feishu-bitable-page.mjs';
import fs from 'fs/promises';

const args = process.argv.slice(2);
const params = {};
for (let i = 0; i < args.length; i += 2) {
  const key = args[i].replace(/^--/, '').replace(/-([a-z])/g, (_, c) => c.toUpperCase());
  params[key] = args[i + 1];
}

// 项目管理看板默认字段模板
const PROJECT_FIELDS = [
  { name: '任务名称', type: 'text' },
  { name: '负责人', type: 'text' },
  { name: '状态', type: 'single_select' },
  { name: '优先级', type: 'single_select' },
  { name: '阶段', type: 'single_select' },
  { name: '开始日期', type: 'date' },
  { name: '截止日期', type: 'date' },
  { name: '进度', type: 'text' },
  { name: '备注', type: 'text' },
];

wrapFeishuOperation('project_board', async () => {
  const user = params.user || 'default';
  const action = params.action;

  if (!action) throw new Error('缺少 --action 参数 (init | add-task | update-cell)');

  const { browser, context } = await createBrowserContext({ user });

  try {
    const page = await context.newPage();

    if (!(await isLoginValid(page, user))) {
      throw new Error(`登录态已过期，请运行: node scripts/feishu-login.mjs ${user}`);
    }

    const bitablePage = new FeishuBitablePage(page, user);

    switch (action) {
      case 'init': {
        const title = params.title;
        if (!title) throw new Error('缺少 --title 参数');

        // 可选：传入初始任务数据
        let initRows = [];
        if (params.dataFile) {
          const data = JSON.parse(await fs.readFile(params.dataFile, 'utf-8'));
          initRows = data.rows || data;
        } else if (params.data) {
          const data = JSON.parse(params.data);
          initRows = Array.isArray(data) ? data : (data.rows || []);
        }

        const result = await bitablePage.withRetry(
          () => bitablePage.createBitable(title, PROJECT_FIELDS, initRows),
          { maxRetries: 1 },
        );

        return {
          ...result,
          fields: PROJECT_FIELDS.map(f => f.name),
          rowCount: initRows.length,
        };
      }

      case 'add-task': {
        const url = params.url;
        if (!url) throw new Error('缺少 --url 参数');

        let tasks;
        if (params.dataFile) {
          const data = JSON.parse(await fs.readFile(params.dataFile, 'utf-8'));
          tasks = Array.isArray(data) ? data : (data.rows || []);
        } else if (params.data) {
          const data = JSON.parse(params.data);
          tasks = Array.isArray(data) ? data : [data];
        } else {
          throw new Error('缺少 --data 或 --data-file 参数');
        }

        await bitablePage.openBitable(url);
        await bitablePage.addRows(PROJECT_FIELDS, tasks);

        return { url, tasksAdded: tasks.length };
      }

      case 'update-cell': {
        const url = params.url;
        const row = parseInt(params.row, 10);
        const col = parseInt(params.col, 10);
        const value = params.value;

        if (!url || isNaN(row) || isNaN(col) || value === undefined) {
          throw new Error('缺少 --url, --row, --col 或 --value 参数');
        }

        await bitablePage.openBitable(url);
        await bitablePage.updateCell(row, col, value);

        return { url, row, col, value, updated: true };
      }

      default:
        throw new Error(`未知 action: ${action}，支持: init | add-task | update-cell`);
    }
  } finally {
    await browser.close();
  }
});
