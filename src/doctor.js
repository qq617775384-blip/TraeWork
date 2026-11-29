import fs from 'node:fs';
import path from 'node:path';
import { launch } from './browser.js';
import { selectors, ROOT } from './config.js';
import { countEach, sleep } from './util.js';
import { log } from './logger.js';

function show(name, results) {
  log(`\n== ${name} ==`);
  for (const r of results) {
    const mark = r.n > 0 ? '✔' : r.n === 0 ? '·' : '✘';
    log(`  ${mark} ${String(r.n).padStart(3)}  ${r.sel}`);
  }
}

async function inspect(page, url, groups) {
  log(`\n打开 ${url}`);
  await page.goto(url, { waitUntil: 'domcontentloaded' }).catch(() => {});
  await sleep(3000);
  for (const [name, list] of groups) show(name, await countEach(page, list));
}

async function main() {
  const { context, page } = await launch({ headless: false });

  await page.goto('https://www.goofish.com', { waitUntil: 'domcontentloaded' }).catch(() => {});
  await sleep(2000);

  await inspect(page, selectors.im.url, [
    ['im.conversationItem', selectors.im.conversationItem],
    ['im.unreadBadge', selectors.im.unreadBadge],
    ['im.messageItem', selectors.im.messageItem],
    ['im.messageList', selectors.im.messageList],
    ['im.input', selectors.im.input],
    ['im.sendButton', selectors.im.sendButton],
  ]);

  await inspect(page, selectors.orders.url, [
    ['orders.orderItem', selectors.orders.orderItem],
  ]);

  await inspect(page, selectors.publish.myItemsUrl, [
    ['publish.myItemCard', selectors.publish.myItemCard],
  ]);

  const shotDir = path.join(ROOT, 'data', 'screenshots');
  fs.mkdirSync(shotDir, { recursive: true });
  const shot = path.join(shotDir, `doctor-${Date.now()}.png`);
  await page.screenshot({ path: shot, fullPage: true }).catch(() => {});

  log('\n截图：', shot);
  log('✔ 表示选择器命中了元素。把命中数 > 0 的选择器留在 config/selectors.json 里，其余删除即可。');
  log('浏览器保持打开，可手动点进一个具体会话再核对。按 Ctrl+C 退出。');

  await new Promise((resolve) => process.once('SIGINT', resolve));
  await context.close();
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
