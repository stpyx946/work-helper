import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/**
 * 统一 Webhook 通知入口
 *
 * 使用方式：
 *   node scripts/notify.mjs --event skill_completed --data '{"skill":"prd","title":"PRD文档"}'
 *   node scripts/notify.mjs --channel feishu --event login_expired --data '{"user":"zhangsan"}'
 */

// ==================== 事件模板 ====================

const EVENT_TEMPLATES = {
  skill_completed: {
    title: (d) => `${d.skill || '任务'} 执行完成`,
    body: (d) => {
      let t = `**Skill**: ${d.skill}`;
      if (d.title) t += `\n**文档**: ${d.title}`;
      if (d.duration) t += `\n**耗时**: ${d.duration}`;
      return t;
    },
    color: 'green',
  },
  skill_failed: {
    title: (d) => `${d.skill || '任务'} 执行失败`,
    body: (d) => `**Skill**: ${d.skill}\n**错误**: ${d.error}`,
    color: 'red',
  },
  feishu_doc_created: {
    title: (d) => `飞书文档已创建`,
    body: (d) => `**标题**: ${d.title}`,
    color: 'green',
  },
  login_expiring: {
    title: () => `飞书登录态即将过期`,
    body: (d) => `**用户**: ${d.user}\n请运行 feishu-login.mjs 重新登录`,
    color: 'orange',
  },
  login_expired: {
    title: () => `飞书登录态已过期`,
    body: (d) => `**用户**: ${d.user}\n请立即重新登录`,
    color: 'red',
  },
  health_check_result: {
    title: (d) => `选择器健康检查 ${d.allPassed ? '通过' : '有失败'}`,
    body: (d) => {
      let t = `**通过**: ${d.passed}/${d.total}`;
      if (d.failed?.length) t += `\n**失败**: ${d.failed.join(', ')}`;
      return t;
    },
    color: 'blue',
  },
  task_analysis_completed: {
    title: () => `任务分析完成`,
    body: (d) => `**总任务数**: ${d.totalTasks || 0}`,
    color: 'blue',
  },
};

const HEADER_COLORS = { green: 'green', red: 'red', orange: 'orange', blue: 'blue' };

// ==================== 飞书群机器人适配器 ====================

async function sendFeishu(config, event, data) {
  const tmpl = EVENT_TEMPLATES[event];
  const title = tmpl?.title(data) || event;
  const body = tmpl?.body(data) || JSON.stringify(data);
  const color = tmpl?.color || 'blue';

  const payload = {
    msg_type: 'interactive',
    card: {
      config: { wide_screen_mode: true },
      header: {
        title: { tag: 'plain_text', content: title },
        template: HEADER_COLORS[color] || 'blue',
      },
      elements: [
        { tag: 'div', text: { tag: 'lark_md', content: body } },
        { tag: 'note', elements: [{ tag: 'plain_text', content: new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' }) }] },
        ...(data.url ? [{ tag: 'action', actions: [{ tag: 'button', text: { tag: 'plain_text', content: '查看详情' }, url: data.url, type: 'primary' }] }] : []),
      ],
    },
  };

  // 签名校验（如配置了 secret）
  if (config.secret) {
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const stringToSign = `${timestamp}\n${config.secret}`;
    const sign = crypto.createHmac('sha256', stringToSign).update('').digest('base64');
    payload.timestamp = timestamp;
    payload.sign = sign;
  }

  const res = await fetch(config.webhookUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!res.ok) throw new Error(`飞书 Webhook 失败: ${res.status}`);
  return res.json();
}

// ==================== 主入口 ====================

async function main() {
  const args = process.argv.slice(2);
  const params = {};
  for (let i = 0; i < args.length; i += 2) {
    params[args[i].replace(/^--/, '')] = args[i + 1];
  }

  const { event, channel } = params;
  if (!event) { console.error('缺少 --event'); process.exit(1); }

  const data = params.data ? JSON.parse(params.data) : {};

  // 加载配置
  const configPath = path.join(__dirname, '..', 'config', 'work-helper.json');
  let config;
  try {
    config = JSON.parse(await fs.readFile(configPath, 'utf-8'));
  } catch {
    console.log(JSON.stringify({ status: 'skipped', reason: '配置文件不存在，跳过通知' }));
    return;
  }

  const webhook = config.webhook;
  if (!webhook?.enabled) {
    console.log(JSON.stringify({ status: 'skipped', reason: 'Webhook 未启用' }));
    return;
  }

  // 检查事件是否订阅
  if (webhook.events && webhook.events[event] === false) {
    console.log(JSON.stringify({ status: 'skipped', reason: `事件 ${event} 未订阅` }));
    return;
  }

  const channels = channel ? [channel] : (webhook.defaultChannels || ['feishu']);
  const results = [];

  for (const ch of channels) {
    const chConfig = webhook.channels?.[ch];
    if (!chConfig?.webhookUrl) {
      results.push({ channel: ch, status: 'skipped', reason: '未配置 webhookUrl' });
      continue;
    }

    try {
      if (ch === 'feishu') {
        await sendFeishu(chConfig, event, data);
      } else {
        // 其他渠道简单 POST
        await fetch(chConfig.webhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ event, data, timestamp: new Date().toISOString() }),
        });
      }
      results.push({ channel: ch, status: 'ok' });
    } catch (error) {
      results.push({ channel: ch, status: 'error', error: error.message });
    }
  }

  console.log(JSON.stringify({ status: results.every(r => r.status === 'ok') ? 'success' : 'partial', event, results }));
}

main().catch(e => {
  console.log(JSON.stringify({ status: 'error', error: e.message }));
});
