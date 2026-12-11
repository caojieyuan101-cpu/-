// 联机网站开放哪些玩法。群测阶段只开经典版（原版规则）+ 武汉会战全役长剧本。
// 改成 null 就恢复三个版本、两个剧本都能选。改完要重新 node build.mjs 并部署。
// build.mjs 会把它注入页面（window.WH_LOCK）：开始页只显示这一个选项；worker.js 建房时也按它强制，不信任网页发来的版本。
export const LOCK = {ver: 'classic0', scen: ''};

// 建房参数按 LOCK 改写；scen '' = 全役长剧本
export function applyLock(o) { return LOCK ? {...o, ver: LOCK.ver, scen: LOCK.scen} : o; }
