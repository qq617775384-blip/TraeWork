import { selectors } from './config.js';
import { notify } from './notify.js';
import { rand, sleep, hash, oneLine } from './util.js';
import { log, warn, debug } from './logger.js';

const S = selectors.orders;
const css = (list) => (list || []).join(', ');

export async function pollOrders(page, state) {
  await page.goto(S.url, { waitUntil: 'domcontentloaded' }).catch(() => {});
  await sleep(rand(1500, 3000));

  const items = page.locator(css(S.orderItem));
  const count = await items.count();
  debug('订单条目数：', count);

  if (!count) {
    warn('未找到订单条目，请运行 npm run doctor 校准 selectors.orders.orderItem');
    return { newOrders: 0 };
  }

  const seen = state.orders || (state.orders = {});
  let newOrders = 0;

  for (let i = 0; i < Math.min(count, 20); i++) {
    let text = '';
    try {
      text = oneLine(await items.nth(i).innerText(), 500);
    } catch {
      continue;
    }
    if (!text) continue;

    const m = text.match(new RegExp(S.orderIdPattern));
    const id = m ? m[1] : hash(text.slice(0, 80));
    if (seen[id]) continue;

    seen[id] = Date.now();
    newOrders++;
    log('新订单：', oneLine(text, 120));
    await notify(`【新订单】\n${oneLine(text, 200)}`);
  }

  return { newOrders };
}
