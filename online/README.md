# 武汉会战1938 · 联机服务器

Cloudflare Worker + Durable Objects。每局一个房间（Durable Object），服务器用和网页同一份 `engine.js` 校验操作、掷骰、结算；网页通过 WebSocket 连房间。

- 随机数种子、牌堆顺序、对方手牌只留在服务器。
- 房间码 6 位；邀请链接 `/?room=房间码`；第三人进入即观战。
- 断线自动重连；刷新页面凭本机凭证回到原座位；局面永久保存，可以分几天下完。
- 本阶段内的移动、拆分、激活等可撤销（服务器保存撤销栈）。

## 限定开放的玩法

`src/lock.js` 里的 `LOCK` 决定网站开放哪个版本、剧本、迷雾（现在：经典版 · 全役 · 无迷雾）。网页启动时从 `/api/ping` 读它，建房时服务器也按它强制。写法和各次上线记录见 [docs/版本迭代.md](../docs/版本迭代.md)。

## 本地运行

```
npm install
npm run dev          # 构建并在 http://127.0.0.1:8787 启动（本地模拟 Cloudflare）
npm test             # 房间核心逻辑测试
node test/e2e_test.mjs   # dev 运行时：两个浏览器对打、观战、断线重连、撤销
```

`node build.mjs` 会把 `prototype/digital/game` 的对战页复制到 `public/`（并打上服务器标记），把 `engine.js` 包成 `src/gen/engine.mjs`。改了对战页或规则后重新构建即可。

## 部署

需要 Cloudflare 账号的 API Token（“编辑 Cloudflare Workers”模板）：

```
CLOUDFLARE_API_TOKEN=... CLOUDFLARE_ACCOUNT_ID=... npm run deploy
```

然后在 Cloudflare 后台给 Worker 绑定自己的域名（workers.dev 域名在国内经常打不开）。
