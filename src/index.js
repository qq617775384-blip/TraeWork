import { app, selectors } from './config.js';
import { launch, isLoggedIn } from './browser.js';
import { openIM, pollIM } from './im.js';
import { pollOrders } from './orders.js';
import { loadState, saveState } from './store.js';
import { sleep, rand } from './util.js';
import { log, warn, error } from './logger.js';

const argv = process.argv.slice(2);
const cmd = argv[0] && !argv[0].startsWith('--') ? argv[0] : 'start';
const flag = (name) => argv.includes(name);
const opt = (name, fallback) => {
  const hit = argv.find((a) => a.startsWith(`--${name}=`));
  return hit ? hit.split('=')[1] : fallback;
};

const dryRun = flag('--dry-run') || app.dryRun;
const once = flag('--once');
const tasks = opt('tasks', 'im,orders').split(',').map((s) => s.trim());

async function login() {
  const { context, page } = await launch({ headless: false });
  await page.goto('https://www.goofish.com', { waitUntil: 'domcontentloaded' }).catch(() => {});
  log('请在打开的浏览器里扫码或账号登录闲鱼。');

  for (let i = 0; i < 180; i++) {
    if (await isLoggedIn(context, page, selectors.im)) {
      log('检测到登录态，已保存到浏览器用户目录。');
      await context.close();
      return;
    }
    await sleep(1000);
  }

  warn('3 分钟内未检测到登录态，请重试：npm run login');
  await context.close();
}

async function run() {
  const state = loadState();
  const { context, page } = await launch();

  if (!(await isLoggedIn(context, page, selectors.im))) {
    warn('看起来还没登录，请先运行：npm run login');
  }

  await openIM(page);

  let stopping = false;
  const stop = () => { stopping = true; log('收到退出信号，保存状态…'); };
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);

  log(`启动：任务=${tasks.join(',')}，${dryRun ? 'dry-run（只打印不发送）' : '实际执行'}`);

  let tick = 0;
  do {
    tick++;
    log(`—— 第 ${tick} 轮 ——`);

    if (tasks.includes('im')) {
      try {
        const r = await pollIM(page, state, { dryRun });
        log(`消息处理：${r.handled} 条`);
      } catch (e) {
        error('消息任务异常：', e.message);
      }
    }

    if (tasks.includes('orders')) {
      try {
        const r = await pollOrders(page, state);
        if (r.newOrders) log(`新订单：${r.newOrders} 个`);
      } catch (e) {
        error('订单任务异常：', e.message);
      }
    }

    saveState(state);
    if (once || stopping) break;

    const secs = rand(app.intervals?.im ?? 60, (app.intervals?.im ?? 60) + 20);
    log(`下一轮约 ${secs} 秒后`);
    for (let s = 0; s < secs && !stopping; s++) await sleep(1000);
  } while (!stopping);

  saveState(state);
  await context.close();
  log('已退出。');
}

if (cmd === 'login') {
  login().catch((e) => { error(e); process.exit(1); });
} else if (cmd === 'doctor') {
  import('./doctor.js');
} else {
  run().catch((e) => { error(e); process.exit(1); });
}
