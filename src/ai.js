import { env, products, rules } from './config.js';
import { warn } from './logger.js';

const hasKeyword = (text, list = []) => list.some((k) => k && text.includes(k));

export function matchProduct(text) {
  const t = String(text || '').toLowerCase();
  if (!t || !products.length) return null;
  for (const p of products) {
    const keys = [p.id, p.title, ...(p.keywords || [])].filter(Boolean);
    if (keys.some((k) => t.includes(String(k).toLowerCase()))) return p;
  }
  return null;
}

export function shouldEscalate(text) {
  return hasKeyword(String(text || ''), rules.escalateKeywords || []);
}

function negotiateOffer(product) {
  const price = Number(product.price) || 0;
  const floor = Number(product.floorPrice) || price;
  const pct = rules.negotiation?.maxDiscountPercent ?? 8;
  const cap = rules.negotiation?.maxDiscountAmount ?? 20;
  const discount = Math.min(Math.round((price * pct) / 100), cap);
  return Math.max(floor, price - discount);
}

// 无大模型时的规则兜底
function ruleReply({ text, product }) {
  const t = String(text || '');

  if (product) {
    for (const faq of product.faqs || []) {
      if (faq.q && t.includes(faq.q)) return faq.a;
    }
    if (hasKeyword(t, ['包邮', '邮费', '运费', '快递'])) return product.shipping || rules.shipping?.note || rules.fallback;
    if (hasKeyword(t, ['发货', '什么时候发', '多久发', '今天发'])) return product.shipping || rules.shipping?.note || rules.fallback;
    if (hasKeyword(t, ['成色', '几成新', '新旧', '状态怎么样'])) return product.condition || rules.fallback;
    if (hasKeyword(t, ['便宜', '优惠', '少点', '最低', '刀', '还能少'])) {
      return `最低 ${negotiateOffer(product)}，这个价已经挺实在了～`;
    }
    if (hasKeyword(t, ['在吗', '还在', '有货', '库存', '还有吗'])) return rules.greeting || '在的，有货可以拍～';
  }

  if (hasKeyword(t, ['在吗', '还在', '有货', '还有吗'])) return rules.greeting || '在的，可以拍～';
  return rules.fallback || '亲，稍等我确认一下～';
}

function buildSystemPrompt(product, maxChars) {
  const lines = [
    '你是闲鱼上的一名个人卖家，正在和买家聊天。',
    `要求：口语化、简短自然，不要客服腔，不要连续使用“亲亲”等叠词，回复不超过 ${maxChars} 字。`,
    '不要承诺未配置的售后、发票、正品保证。不要主动加微信、不要引流到站外。',
    '遇到退款、退货、投诉、假货、举报等纠纷，只输出 [转人工]，不要自行处理。',
  ];
  if (product) {
    lines.push('【当前商品】');
    lines.push(`标题：${product.title}`);
    lines.push(`售价：${product.price} 元；底价：${product.floorPrice} 元（绝不能低于此价）`);
    lines.push(`成色：${product.condition}`);
    lines.push(`发货：${product.shipping}`);
    for (const f of product.faqs || []) lines.push(`Q: ${f.q} A: ${f.a}`);
  }
  if (rules.extraPrompt) lines.push(rules.extraPrompt);
  return lines.join('\n');
}

export async function generateReply({ history = [], lastBuyerMessage, product = null, maxChars = 60 }) {
  const text = String(lastBuyerMessage || '');

  if (shouldEscalate(text)) {
    return { text: null, escalate: true, reason: '命中转人工关键词' };
  }

  const matched =
    product ||
    matchProduct(text) ||
    // 只卖一件商品时，默认用它作答，避免每条消息都要带商品名
    (products.filter((p) => Number(p.stock ?? 1) > 0).length === 1
      ? products.find((p) => Number(p.stock ?? 1) > 0)
      : null);

  if (!env.aiApiKey) {
    return { text: ruleReply({ text, product: matched }), escalate: false, mode: 'rule', product: matched };
  }

  const messages = [
    { role: 'system', content: buildSystemPrompt(matched, maxChars) },
    ...history.slice(-10).map((m) => ({
      role: m.role === 'buyer' ? 'user' : 'assistant',
      content: m.text,
    })),
    { role: 'user', content: text },
  ];

  try {
    const res = await fetch(`${env.aiBaseUrl.replace(/\/+$/, '')}/chat/completions`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${env.aiApiKey}`,
      },
      body: JSON.stringify({
        model: env.aiModel,
        messages,
        temperature: 0.7,
        max_tokens: 300,
      }),
      signal: AbortSignal.timeout(20000),
    });

    if (!res.ok) throw new Error(`HTTP ${res.status} ${await res.text()}`);
    const data = await res.json();
    let reply = (data.choices?.[0]?.message?.content || '').trim();

    if (!reply) throw new Error('模型返回空内容');
    if (reply.includes('[转人工]')) {
      return { text: null, escalate: true, reason: '模型判定转人工' };
    }

    reply = reply.replace(/^["“]|["”]$/g, '').trim();
    return { text: reply, escalate: false, mode: 'llm', product: matched };
  } catch (e) {
    warn('AI 调用失败，回退规则：', e.message);
    return { text: ruleReply({ text, product: matched }), escalate: false, mode: 'rule-fallback', product: matched };
  }
}
