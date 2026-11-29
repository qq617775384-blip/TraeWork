import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './config.js';

const FILE = path.join(ROOT, 'data', 'state.json');
const MAX_REPLIED = 800;
const MAX_ORDERS = 800;

export function loadState() {
  try {
    const s = JSON.parse(fs.readFileSync(FILE, 'utf8'));
    return { replied: {}, orders: {}, ...s };
  } catch {
    return { replied: {}, orders: {} };
  }
}

function trim(obj, max) {
  const keys = Object.keys(obj);
  if (keys.length <= max) return;
  keys.sort((a, b) => (obj[a] || 0) - (obj[b] || 0));
  for (const k of keys.slice(0, keys.length - max)) delete obj[k];
}

export function saveState(state) {
  trim(state.replied, MAX_REPLIED);
  trim(state.orders, MAX_ORDERS);
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  fs.writeFileSync(FILE, JSON.stringify(state, null, 2));
}
