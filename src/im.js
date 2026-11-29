import { app, selectors } from './config.js';
import { generateReply, matchProduct } from './ai.js';
import { notify } from './notify.js';
import { humanDelay, rand, sleep, hash, oneLine } from './util.js';
import { log, warn, debug } from './logger.js';

const S = selectors.im;
const css = (list) => (list || []).join(', ');

let replyTimestamps = [];

function rateLimited() {
  const now = Date.now();
  replyTimestamps = replyTimestamps.filter((t) => now - t < 60000);
  return replyTimestamps.length >= (app.limits?.maxRepliesPerMinute ?? 6);
}

async function firstOf(page, candidates, timeout = 1200) {
  for (const sel of candidates || []) {
    try {
      const loc = page.locator(sel).first();
      await loc.waitFor({ state: 'attached', timeout });
      if (await loc.count()) return loc;
    } catch {
      // 下一个
    }
  }
  return null;
}

export async function openIM(page) {
  await page.goto(S.url, { waitUntil: 'domcontentloaded' }).catch(() => {});
  await sleep(rand(1200, 2500));
}

async function roleOf(page, el, cls) {
  const c = String(cls || '').toLowerCase();
  if ((S.outboundClassHints || []).some((h) => c.includes(h))) return 'seller';
  if ((S.inboundClassHints || []).some((h) => c.includes(h))) return 'buyer';

  // 类名无法判断时，用气泡相对消息区中心的水平位置判断
  try {
    const box = await el.boundingBox();
    const container = await firstOf(page, S.messageList, 800);
    const cbox = container ? await container.boundingBox() : null;
    const center = cbox ? cbox.x + cbox.width / 2 : 0;
    if (box && center) return box.x + box.width / 2 > center ? 'seller' : 'buyer';
  } catch {
    // ignore
  }
  return 'unknown';
}

export async function pollIM(page, state, { dryRun = app.dryRun } = {}) {
  if (!page.url().includes('/im')) await openIM(page);

  const convs = page.locator(css(S.conversationItem));
  const total = await convs.count();
  debug('会话条目数：', total);

  if (!total) {
    warn('未找到会话列表，请运行 npm run doctor 校准 selectors.im.conversationItem');
    return { handled: 0 };
  }

  const targets = [];
  for (let i = 0; i < total; i++) {
    const c = convs.nth(i);
    let unread = false;
    try {
      unread = (await c.locator(css(S.unreadBadge)).count()) > 0;
      if (!unread) {
        const label = await c.getAttribute('aria-label').catch(() => '');
        unread = /未读|unread|\d+\s*条?/.test(label || '');
      }
    } catch {
      // ignore
    }
    if (unread) targets.push(i);
  }

  // 没有识别到未读时，退化为检查前几个会话（只对最后一条是买家消息的才回复）
  const candidates = targets.length ? targets : [0, 1, 2].filter((i) => i < total);
  debug('待处理会话索引：', candidates);

  let handled = 0;
  for (const i of candidates.slice(0, 3)) {
    if (rateLimited()) {
      warn('达到每分钟回复上限，本轮暂停');
      break;
    }
    try {
      const ok = await handleConversation(page, convs.nth(i), state, { dryRun });
      if (ok) handled++;
    } catch (e) {
      warn('处理会话失败：', e.message);
    }
    await humanDelay();
  }

  return { handled };
}

async function handleConversation(page, conv, state, { dryRun }) {
  await conv.click();
  await sleep(rand(900, 1800));

  let title = '';
  try {
    title = oneLine(await conv.locator(css(S.conversationTitle)).first().innerText(), 30);
  } catch {
    // 标题拿不到就用时间戳兜底
  }
  const convKey = title || `conv-${Date.now()}`;

  const items = page.locator(css(S.messageItem));
  const count = await items.count();
  if (!count) {
    warn(`[${convKey}] 未找到消息节点，请校准 selectors.im.messageItem`);
    return false;
  }

  const messages = [];
  for (let i = Math.max(0, count - 20); i < count; i++) {
    const el = items.nth(i);
    let cls = '';
    let text = '';
    try {
      cls = (await el.getAttribute('class')) || '';
      text = oneLine(await el.innerText(), 500);
    } catch {
      continue;
    }
    if (!text) continue;
    messages.push({ role: await roleOf(page, el, cls), text });
  }

  const last = messages[messages.length - 1];
  if (!last || last.role !== 'buyer') return false;

  const msgId = hash(`${convKey}:${last.text}`);
  if (state.replied[msgId]) return false;

  const reply = await generateReply({
    history: messages,
    lastBuyerMessage: last.text,
    // 会话标题通常是商品名，优先用它定位商品
    product: matchProduct(convKey) || matchProduct(messages.slice(0, 3).map((m) => m.text).join(' ')),
    maxChars: app.reply?.maxChars ?? 60,
  });

  if (reply.escalate) {
    log(`[${convKey}] 转人工：${last.text}`);
    await notify(`【需人工】${convKey}\n买家：${last.text}\n原因：${reply.reason || '纠纷/敏感'}`);
    state.replied[msgId] = Date.now();
    return false;
  }

  if (!reply.text) return false;

  log(`[${convKey}] 买家：${last.text}`);
  log(`[${convKey}] 回复(${reply.mode})：${reply.text}`);

  if (dryRun) {
    state.replied[msgId] = Date.now();
    return true;
  }

  const sent = await sendMessage(page, reply.text);
  if (!sent) {
    warn(`[${convKey}] 发送失败，请校准 selectors.im.input / sendButton`);
    return false;
  }

  state.replied[msgId] = Date.now();
  replyTimestamps.push(Date.now());
  await notify(`【已自动回复】${convKey}\n买家：${last.text}\n回复：${reply.text}`);
  return true;
}

async function sendMessage(page, text) {
  const input = await firstOf(page, S.input);
  if (!input) return false;

  await input.click().catch(() => {});
  const tag = await input.evaluate((el) => el.tagName.toLowerCase()).catch(() => '');

  if (tag === 'textarea' || tag === 'input') {
    await input.fill('').catch(() => {});
    await input.pressSequentially(text, {
      delay: rand(app.delay?.typeMinMs ?? 40, app.delay?.typeMaxMs ?? 120),
    });
  } else {
    await input.evaluate((el, t) => {
      el.focus();
      document.execCommand('insertText', false, t);
    }, text);
  }

  await sleep(rand(300, 800));

  const btn = await firstOf(page, S.sendButton, 800);
  if (btn) await btn.click().catch(() => {});
  else await input.press('Enter').catch(() => {});

  await sleep(rand(700, 1400));
  return true;
}
