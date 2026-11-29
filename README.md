# 闲鱼本地自动化助手

用 Playwright 驱动你本机已登录的闲鱼网页版，做三件事：

- **AI 客服**：轮询买家消息 → 大模型生成回复（无 Key 时走规则兜底）→ 自动发送；纠纷类关键词转人工并推送通知
- **订单提醒**：监控卖出订单，新订单推送到飞书 / 企业微信 / Server酱
- **发布 / 下架**：按配置的商品信息自动填表发布，按关键词下架（默认 dry-run，需显式开启）

> ⚠️ 风险声明：闲鱼用户协议限制自动化访问。本项目仅用于个人学习与自用效率工具，请控制频率、保持拟人化节奏。批量账号、高频群发、绕过风控等行为可能导致限流或封号，风险自负。默认 `dryRun: true`，即首次运行只打印不发送。

## 快速开始

```bash
# 1. 安装依赖与浏览器
npm install
npx playwright install chromium

# 2. 配置
cp .env.example .env      # 填入 AI_API_KEY 和（可选）NOTIFY_WEBHOOK

# 3. 登录（会打开浏览器，扫码后自动保存登录态到 .browser-profile）
npm run login

# 4. 校准选择器（重要，见下）
npm run doctor

# 5. 演练：只打印不发送
npm run dry

# 6. 正式运行
npm start
```

## 必须先校准选择器

闲鱼网页版会改版，`config/selectors.json` 里的类名是候选值。运行 `npm run doctor` 后：

- 终端会输出每个选择器命中的元素数量（`✔` 命中 / `·` 未命中）
- 同时把页面截图存到 `data/screenshots/`
- 把命中数 > 0 的选择器留下，其余删掉，即可

如果 doctor 里所有候选都没命中，用浏览器 F12 检查真实类名，替换 `conversationItem`、`messageItem`、`input` 这三个关键项。

## 配置说明

| 文件 | 作用 |
| --- | --- |
| `config/products.json` | 商品知识库：标题、售价、**底价**、成色、发货、常见问答、关键词 |
| `config/rules.json` | 转人工关键词、议价上限、兜底话术、补充提示词 |
| `config/app.json` | 轮询间隔、频率上限、拟人化延迟、`dryRun` 开关 |
| `config/selectors.json` | 页面选择器（需校准） |
| `.env` | 大模型 Key、通知 webhook、浏览器目录 |

- 底价 `floorPrice` 是硬约束，规则兜底和模型提示词都会限制不报低于该价。
- 命中 `escalateKeywords`（退款、投诉、假货等）时不自动回复，改为推送「需人工」通知。
- 通知 webhook 支持飞书机器人、企业微信群机器人、Server酱，按 URL 自动识别格式。

## 运行模式

```bash
npm start                 # 常驻轮询（im + orders）
npm start -- --once       # 只跑一轮
npm start -- --dry-run    # 只打印不发送
npm start -- --tasks=im   # 只跑客服，不查订单
```

## 目录结构

```
config/        配置与商品知识库
src/
  index.js     入口与调度
  browser.js   持久化浏览器（保存登录态）
  im.js        消息轮询与自动回复
  ai.js        大模型调用 + 规则兜底 + 转人工判断
  orders.js    订单监控
  items.js     发布 / 下架
  notify.js    多平台通知
  doctor.js    选择器校准工具
  store.js     已回复/已通知去重状态
data/          运行时状态与截图（已 gitignore）
```

## 常见问题

- **一直提示未登录**：`npm run login` 后不要手动关闭浏览器，等它检测到登录态自动关闭。
- **消息发了没反应**：多半是 `input` / `sendButton` 选择器不准，跑 `npm run doctor` 进到具体会话再核对。
- **想更稳**：把 `app.json` 的 `intervals.im` 调到 120 秒以上，`maxRepliesPerMinute` 调到 3 以下。
- **自动发布失败**：发布流程 DOM 最不稳定，建议先用 `items.js` 的 `publishItem` 在 dry-run 下校验字段，再手动跑一次核对。
