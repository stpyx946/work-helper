/**
 * 通过飞书开放 API 直接操作 Bitable（服务端调用，绕过 DOM）
 *
 * 支持：
 * 1. 创建 Bitable
 * 2. 设置标题
 * 3. 添加字段
 * 4. 批量添加记录
 *
 * API 文档: https://open.feishu.cn/document/server-docs/docs/bitable-v1/app-table/table-record/create
 */
import { createBrowserContext, getFeishuBaseUrl } from '../playwright/browser-manager.mjs';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/**
 * 从 storageState 提取访问令牌
 */
async function getAccessToken(user = 'default') {
  const storageStatePath = path.join(__dirname, '..', 'auth', user, 'storage-state.json');
  const state = JSON.parse(fs.readFileSync(storageStatePath, 'utf-8'));

  // 尝试从 cookie 提取 session token
  const sessionCookie = state.cookies?.find(c => c.name === 'session');
  if (sessionCookie) {
    return { type: 'cookie', value: sessionCookie.value, domain: sessionCookie.domain };
  }

  // 尝试从 localStorage 提取 token
  if (state.origins) {
    for (const origin of state.origins) {
      if (origin.origin.includes('feishu.cn')) {
        const tokenLocal = origin.localStorage?.find(s => s.key === 'access_token');
        if (tokenLocal) return { type: 'token', value: tokenLocal.value };
      }
    }
  }
  return null;
}

/**
 * 发起 API 请求
 */
async function feishuApiRequest(method, path, body, tokenInfo) {
  const baseUrl = 'https://my.feishu.cn';
  const headers = {
    'Content-Type': 'application/json',
  };

  if (tokenInfo.type === 'cookie') {
    headers['Cookie'] = `session=${tokenInfo.value}`;
  } else {
    headers['Authorization'] = `Bearer ${tokenInfo.value}`;
  }

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined
  });

  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch {
    return { raw: text, status: res.status };
  }
}

/**
 * 创建 Bitable
 */
async function createBitable(title, tokenInfo) {
  // 创建多维表格
  const res = await feishuApiRequest('POST', '/space/api/bitable', { title }, tokenInfo);
  console.log('Create Bitable result:', JSON.stringify(res).substring(0, 300));

  // 从 URL 中提取 token (wiki/xxx 格式)
  if (res.data?.url) {
    const match = res.data.url.match(/wiki\/([^?]+)/);
    if (match) return { token: match[1], url: res.data.url };
  }
  if (res.data?.bitable_url) {
    const match = res.data.bitable_url.match(/wiki\/([^?]+)/);
    if (match) return { token: match[1], url: res.data.bitable_url };
  }

  console.log('Full create response:', JSON.stringify(res));
  return null;
}

/**
 * 获取 Bitable 的 table 信息
 */
async function getBitableTables(bitableToken, tokenInfo) {
  const res = await feishuApiRequest('GET', `/space/api/bitable/${bitableToken}/table`, null, tokenInfo);
  console.log('Tables:', JSON.stringify(res).substring(0, 300));
  return res;
}

/**
 * 添加字段
 */
async function addField(bitableToken, tableId, fieldDef, tokenInfo) {
  const res = await feishuApiRequest('POST', `/space/api/bitable/${bitableToken}/table/${tableId}/field`, fieldDef, tokenInfo);
  return res;
}

/**
 * 批量添加记录
 */
async function addRecords(bitableToken, tableId, records, tokenInfo) {
  const res = await feishuApiRequest('POST', `/space/api/bitable/${bitableToken}/table/${tableId}/record/batch_create`, {
    records: records.map(fields => ({
      fields
    }))
  }, tokenInfo);
  return res;
}

/**
 * 主函数
 */
async function main() {
  console.log('=== Feishu Bitable API Test ===\n');

  // 获取 token
  const tokenInfo = await getAccessToken('default');
  if (!tokenInfo) {
    console.error('无法获取访问令牌，请重新登录');
    process.exit(1);
  }
  console.log('Token type:', tokenInfo.type);

  // 测试：获取已有 Bitable 信息
  const testToken = 'Q6bgwYq4RihKQokstIEckVPxnHd'; // 已有 Bitable
  console.log('\n=== 测试获取 Bitable 信息 ===');
  const tables = await getBitableTables(testToken, tokenInfo);

  if (tables.data?.items) {
    const tableId = tables.data.items[0]?.table_id;
    console.log('Table ID:', tableId);

    if (tableId) {
      // 测试添加字段
      console.log('\n=== 测试添加字段 ===');
      const fieldRes = await addField(testToken, tableId, {
        field_name: 'API测试字段',
        type: 1 // 1=text
      }, tokenInfo);
      console.log('Add field result:', JSON.stringify(fieldRes).substring(0, 300));
    }
  }

  console.log('\n=== Done ===');
}

main().catch(console.error);
