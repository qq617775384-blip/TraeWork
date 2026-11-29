const ts = () => new Date().toLocaleString('zh-CN', { hour12: false });

export const log = (...args) => console.log(`[${ts()}]`, ...args);
export const warn = (...args) => console.warn(`[${ts()}] WARN`, ...args);
export const error = (...args) => console.error(`[${ts()}] ERROR`, ...args);

let debugEnabled = process.env.DEBUG === '1';
export const setDebug = (v) => { debugEnabled = !!v; };
export const debug = (...args) => { if (debugEnabled) console.log(`[${ts()}] DEBUG`, ...args); };
