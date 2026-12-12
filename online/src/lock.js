// 联机网站（wuhan1938.workers.dev）限定哪些玩法。Claude 里的对战页不受影响。
// 每一项都可以单独写或删掉；删掉某一项 = 那一项让玩家自己选；整个写成 null = 全部放开。
//   ver ：'classic0' 经典版（原版规则） / 'classic' 增强版 / 'cards' 卡牌版
//   scen：'' 武汉会战全役（长剧本） / 'jj' 马当—九江短剧本
//   fog ：'off' 不开战争迷雾 / 'light' 固定轻度迷雾 / 'std' 固定标准迷雾
// 网页启动时从 /api/ping 读它，开始页只显示允许的选项；worker.js 建房时也按它强制。
// 改完在部署文件夹运行 npx wrangler deploy 就生效。版本记录见 docs/版本迭代.md。
export const LOCK = {ver: 'classic0', fog: 'off'};   // 12-12 整改第三期：放开马当—九江短剧本（全役、短剧本都能选）

// 整改第二期规则（经典版：开局部署、放开反击、登陆当回合不能打要塞、城与时间计分、史实复核）。
// 线上出问题时把 true 改成 false 再部署：之后新开的局退回第一期的规则；已经开着的局不受影响。
export const P2 = true;

// 建房参数按 LOCK 改写（fog 'off' 在房间里存成空串 = 无迷雾）
export function applyLock(o) {
  if (!LOCK) return o;
  const r = {...o};
  if ('ver' in LOCK) r.ver = LOCK.ver;
  if ('scen' in LOCK) r.scen = LOCK.scen;
  if ('fog' in LOCK) r.fog = LOCK.fog === 'off' ? '' : LOCK.fog;
  return r;
}
