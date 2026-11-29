import fs from 'node:fs';
import path from 'node:path';
import { selectors } from './config.js';
import { rand, sleep, humanDelay, oneLine } from './util.js';
import { log, warn } from './logger.js';

const S = selectors.publish;
const css = (list) => (list || []).join(', ');

async function fillField(page, candidates, value) {
  for (const sel of candidates || []) {
    const loc = page.locator(sel).first();
    if (await loc.count().catch(() => 0)) {
      try {
        await loc.fill(value);
        return true;
      } catch {
        try {
          await loc.click();
          await page.keyboard.type(value);
          return true;
        } catch {
          // 试下一个
        }
      }
    }
  }
  return false;
}

export async function publishItem(page, product, { dryRun = true } = {}) {
  if (!product) throw new Error('缺少商品配置');
  log(`准备发布：${product.title} ¥${product.price}`);

  if (dryRun) {
    log('dry-run：不实际发布，只校验配置字段');
    return { ok: true, dryRun: true };
  }

  await page.goto(S.url, { waitUntil: 'domcontentloaded' });
  await sleep(rand(1500, 3000));

  const okTitle = await fillField(page, S.titleInput, product.title);
  const okDesc = await fillField(page, S.descInput, product.condition || product.title);
  const okPrice = await fillField(page, S.priceInput, String(product.price));

  if (!okTitle || !okPrice) {
    throw new Error('未找到标题/价格输入框，请校准 config/selectors.json 的 publish 部分');
  }
  if (!okDesc) warn('未找到描述输入框，描述可能为空');

  if (product.images?.length) {
    const files = product.images
      .map((p) => path.resolve(p))
      .filter((f) => fs.existsSync(f));
    const fileInput = page.locator(css(S.imageInput)).first();
    if (files.length && (await fileInput.count())) await fileInput.setInputFiles(files);
  }

  await humanDelay();
  const submit = page.locator(css(S.submitButton)).first();
  if (await submit.count()) await submit.click();
  else warn('未找到发布按钮，请手动点击发布');

  return { ok: true };
}

export async function delistByKeyword(page, keyword, { dryRun = true } = {}) {
  log(`准备下架包含「${keyword}」的商品`);
  if (dryRun) {
    log('dry-run：不实际下架');
    return { ok: true, dryRun: true };
  }

  await page.goto(S.myItemsUrl, { waitUntil: 'domcontentloaded' });
  await sleep(rand(1200, 2500));

  const cards = page.locator(css(S.myItemCard));
  const count = await cards.count();
  if (!count) {
    warn('未找到我发布的商品，请校准 selectors.publish.myItemCard');
    return { ok: false };
  }

  for (let i = 0; i < count; i++) {
    const card = cards.nth(i);
    const text = await card.innerText().catch(() => '');
    if (!text.includes(keyword)) continue;

    const btn = card.locator(css(S.delistButton)).first();
    if (await btn.count()) {
      await btn.click();
      await sleep(rand(800, 1600));
      log('已点击下架：', oneLine(text, 60));
      return { ok: true };
    }
  }

  warn('没有找到匹配的商品或下架按钮');
  return { ok: false };
}

export async function listMyItems(page) {
  await page.goto(S.myItemsUrl, { waitUntil: 'domcontentloaded' });
  await sleep(rand(1200, 2500));

  const cards = page.locator(css(S.myItemCard));
  const count = await cards.count();
  const out = [];
  for (let i = 0; i < count; i++) {
    try {
      out.push(oneLine(await cards.nth(i).innerText(), 120));
    } catch {
      // ignore
    }
  }
  return out;
}
