import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// Node 20.12+ 内置 .env 加载，避免额外依赖
try {
  process.loadEnvFile(path.join(ROOT, '.env'));
} catch {
  // .env 不存在时忽略
}

function readJson(file, fallback) {
  const abs = path.join(ROOT, file);
  try {
    return JSON.parse(fs.readFileSync(abs, 'utf8'));
  } catch (e) {
    if (fallback !== undefined) return fallback;
    throw new Error(`读取配置失败：${abs}\n${e.message}`);
  }
}

export const app = readJson('config/app.json');
export const selectors = readJson('config/selectors.json');
export const rules = readJson('config/rules.json', {});
export const products = readJson('config/products.json', []);

export const env = {
  aiBaseUrl: process.env.AI_BASE_URL || 'https://api.deepseek.com/v1',
  aiApiKey: process.env.AI_API_KEY || '',
  aiModel: process.env.AI_MODEL || 'deepseek-chat',
  notifyWebhook: process.env.NOTIFY_WEBHOOK || '',
  userDataDir: process.env.USER_DATA_DIR || path.join(ROOT, '.browser-profile'),
  headless: process.env.HEADLESS === '1',
  debug: process.env.DEBUG === '1',
};
