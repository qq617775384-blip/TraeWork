import { chromium } from 'playwright';
import fs from 'node:fs';
import { app, env } from './config.js';
import { log } from './logger.js';

export async function launch({ headless = env.headless } = {}) {
  fs.mkdirSync(env.userDataDir, { recursive: true });

  const context = await chromium.launchPersistentContext(env.userDataDir, {
    headless,
    locale: 'zh-CN',
    timezoneId: 'Asia/Shanghai',
    viewport: { width: 1440, height: 900 },
    slowMo: app.browser?.slowMo ?? 0,
    args: ['--disable-blink-features=AutomationControlled', '--start-maximized'],
  });

  await context.addInitScript(() => {
    try {
      Object.defineProperty(navigator, 'webdriver', { get: () => undefined });
      window.chrome = window.chrome || { runtime: {} };
    } catch {
      // ignore
    }
  });

  const page = context.pages()[0] || (await context.newPage());
  log('浏览器已启动，用户数据目录：', env.userDataDir);
  return { context, page };
}

export async function isLoggedIn(context, page, imSelectors) {
  try {
    const cookies = await context.cookies('https://www.goofish.com');
    if (cookies.some((c) => c.name === 'unb' && c.value)) return true;
  } catch {
    // ignore
  }

  for (const sel of imSelectors?.loginIndicator || []) {
    try {
      if (await page.locator(sel).first().count()) return true;
    } catch {
      // ignore
    }
  }
  return false;
}
