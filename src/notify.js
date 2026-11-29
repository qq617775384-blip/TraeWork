import { env } from './config.js';
import { log, warn } from './logger.js';

function buildRequest(url, text) {
  if (url.includes('open.feishu.cn')) {
    return {
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ msg_type: 'text', content: { text } }),
    };
  }
  if (url.includes('qyapi.weixin.qq.com')) {
    return {
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ msgtype: 'text', text: { content: text } }),
    };
  }
  if (url.includes('sctapi.ftqq.com') || url.includes('sct.ftqq.com')) {
    return {
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ title: '闲鱼助手', desp: text }).toString(),
    };
  }
  return {
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ text }),
  };
}

export async function notify(text) {
  log('通知：', text.replace(/\n/g, ' | '));

  if (!env.notifyWebhook) return;

  try {
    const { headers, body } = buildRequest(env.notifyWebhook, text);
    const res = await fetch(env.notifyWebhook, {
      method: 'POST',
      headers,
      body,
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) warn('通知返回异常：', res.status);
  } catch (e) {
    warn('通知发送失败：', e.message);
  }
}
