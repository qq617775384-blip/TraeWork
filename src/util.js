import crypto from 'node:crypto';
import { app } from './config.js';

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

// 拟人化停顿
export const humanDelay = (mult = 1) =>
  sleep(rand(app.delay?.minMs ?? 1500, app.delay?.maxMs ?? 4500) * mult);

export const hash = (s) =>
  crypto.createHash('sha1').update(String(s)).digest('hex').slice(0, 12);

export const oneLine = (s, max = 120) =>
  String(s || '').replace(/\s+/g, ' ').trim().slice(0, max);

// 依次尝试多个候选选择器，返回第一个存在的 locator
export async function firstWithContent(page, candidates, timeout = 1500) {
  for (const sel of candidates || []) {
    try {
      const loc = page.locator(sel).first();
      await loc.waitFor({ state: 'attached', timeout });
      if (await loc.count()) return loc;
    } catch {
      // 该选择器不命中，继续下一个
    }
  }
  return null;
}

export async function countEach(page, candidates) {
  const out = [];
  for (const sel of candidates || []) {
    try {
      out.push({ sel, n: await page.locator(sel).count() });
    } catch {
      out.push({ sel, n: -1 });
    }
  }
  return out;
}
