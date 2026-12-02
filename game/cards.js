// 卡牌数据：朝代、皇帝、名将名士、无名小兵生成器
'use strict';

const DYNASTIES = {
  qin:    { key: 'qin',    name: '秦',   seal: '秦', color: '#3a3a3a', places: ['咸阳', '栎阳', '雍城', '陇西', '上郡', '巴蜀'] },
  han:    { key: 'han',    name: '汉',   seal: '汉', color: '#9b1c1c', places: ['长安', '洛阳', '河西', '南阳', '颍川', '代郡'] },
  sanguo: { key: 'sanguo', name: '三国', seal: '魏', color: '#1d5c4f', places: ['许昌', '成都', '建业', '襄阳', '汉中', '江陵'] },
  tang:   { key: 'tang',   name: '唐',   seal: '唐', color: '#a0761b', places: ['长安', '洛阳', '太原', '幽州', '扬州', '安西'] },
};
const DYN_KEYS = Object.keys(DYNASTIES);

// ---------- 皇帝（主帅） ----------
const EMPERORS = [
  { id: 'qin_shihuang', name: '嬴政', title: '秦始皇', dynasty: 'qin', hp: 32,
    passive: { key: 'qinlaw', name: '秦法', text: '你爆牌时，保留其中点数最低的两张牌。' },
    ult: { key: 'sweep', name: '横扫六合', text: '敌方前线所有武将受到 3 点伤害。' } },
  { id: 'han_wudi', name: '刘彻', title: '汉武帝', dynasty: 'han', hp: 30,
    passive: { key: 'cavalry', name: '开疆', text: '你每部署一名骑兵，获得 1 颗将星。' },
    ult: { key: 'langjuxu', name: '封狼居胥', text: '本回合你的骑兵无视阻挡，直接攻击敌方皇帝。' } },
  { id: 'wei_wudi', name: '曹操', title: '魏武帝', dynasty: 'sanguo', hp: 33,
    passive: { key: 'jianxiong', name: '奸雄', text: '你的武将每阵亡一名，你获得 2 颗将星；敌方爆牌时，你也获得 2 颗将星。' },
    ult: { key: 'guandu', name: '火烧乌巢', text: '消灭敌方朝堂上的所有文人；对方下回合无法征兵。' } },
  { id: 'tang_taizong', name: '李世民', title: '唐太宗', dynasty: 'tang', hp: 29,
    passive: { key: 'zhenguan', name: '贞观', text: '你的征兵上限 +1。' },
    ult: { key: 'xuanwu', name: '玄武门', text: '消灭敌方攻击力最高的武将。' } },
];

// ---------- 关键词说明 ----------
const KEYWORDS = {
  '冲锋': '部署当回合就能攻击（骑兵自带）。',
  '远射': '攻击敌方前线血量最低的单位；敌方前线无人时打皇帝（弓兵自带）。',
  '坚守': '受到的伤害 -1。',
  '破阵': '击杀敌军后，多余的伤害打向敌方皇帝。',
  '连击': '每回合攻击两次。',
  '过关斩将': '每击杀一名敌军，攻击永久 +1。',
  '多多益善': '你前线每有一名其他武将，攻击 +1。',
};

// ---------- 名将（SR / SSR 武将） ----------
const NAMED_GENERALS = [
  { id: 'baiqi', name: '白起', dynasty: 'qin', rarity: 'SSR', troop: '枪', points: 9, atk: 6, hp: 7, keywords: ['破阵'],
    onDeploy: { k: 'strike', n: 3 }, text: '登场：对面敌军受到 3 点伤害。', flavor: '长平一战，威震六国。' },
  { id: 'wangjian', name: '王翦', dynasty: 'qin', rarity: 'SR', troop: '枪', points: 7, atk: 4, hp: 8, keywords: ['坚守'],
    text: '', flavor: '六十万大军，一举灭楚。' },
  { id: 'mengtian', name: '蒙恬', dynasty: 'qin', rarity: 'SR', troop: '骑', points: 6, atk: 4, hp: 5, keywords: ['冲锋', '坚守'],
    text: '', flavor: '北逐匈奴七百余里。' },

  { id: 'hanxin', name: '韩信', dynasty: 'han', rarity: 'SSR', troop: '枪', points: 9, atk: 4, hp: 7, keywords: ['多多益善'],
    text: '', flavor: '韩信点兵，多多益善。' },
  { id: 'weiqing', name: '卫青', dynasty: 'han', rarity: 'SR', troop: '骑', points: 7, atk: 5, hp: 5, keywords: ['冲锋', '破阵'],
    text: '', flavor: '七战七捷，收复河朔。' },
  { id: 'huoqubing', name: '霍去病', dynasty: 'han', rarity: 'SSR', troop: '骑', points: 8, atk: 3, hp: 5, keywords: ['冲锋', '连击'],
    text: '', flavor: '匈奴未灭，何以家为。' },

  { id: 'guanyu', name: '关羽', dynasty: 'sanguo', rarity: 'SSR', troop: '骑', points: 9, atk: 5, hp: 7, keywords: ['冲锋', '过关斩将'],
    text: '', flavor: '温酒斩华雄。' },
  { id: 'zhangfei', name: '张飞', dynasty: 'sanguo', rarity: 'SR', troop: '枪', points: 7, atk: 5, hp: 6, keywords: [],
    onDeploy: { k: 'strike', n: 2 }, text: '登场：对面敌军受到 2 点伤害。', flavor: '据水断桥，喝退曹军。' },
  { id: 'zhaoyun', name: '赵云', dynasty: 'sanguo', rarity: 'SR', troop: '骑', points: 7, atk: 4, hp: 6, keywords: ['冲锋', '坚守'],
    text: '', flavor: '一身是胆。' },

  { id: 'qinqiong', name: '秦琼', dynasty: 'tang', rarity: 'SR', troop: '枪', points: 7, atk: 5, hp: 6, keywords: ['破阵'],
    text: '', flavor: '马踏黄河两岸，锏打三州六府。' },
  { id: 'yuchigong', name: '尉迟恭', dynasty: 'tang', rarity: 'SR', troop: '骑', points: 7, atk: 5, hp: 5, keywords: ['冲锋'],
    onDeploy: { k: 'heal', n: 2 }, text: '登场：你的皇帝回复 2 点血。', flavor: '单骑救主。' },
  { id: 'xuerengui', name: '薛仁贵', dynasty: 'tang', rarity: 'SSR', troop: '弓', points: 8, atk: 5, hp: 5, keywords: ['远射'],
    onDeploy: { k: 'arrows', n: 2, count: 3 }, text: '登场：随机三名敌军各受到 2 点伤害。', flavor: '三箭定天山。' },
];

// ---------- 名士（SR / SSR 文人） ----------
const NAMED_SCHOLARS = [
  { id: 'shangyang', name: '商鞅', dynasty: 'qin', rarity: 'SSR', points: 5, passive: ['farm'],
    text: '每回合开始，你获得 1 颗将星。', flavor: '徙木立信，变法强秦。' },
  { id: 'lisi', name: '李斯', dynasty: 'qin', rarity: 'SR', points: 4, passive: ['steady'],
    text: '你的征兵上限 +1。', flavor: '书同文，车同轨。' },

  { id: 'zhangliang', name: '张良', dynasty: 'han', rarity: 'SSR', points: 5, passive: ['peek', 'farm'],
    text: '征兵时能看到牌库顶的下一张牌。每回合开始，你获得 1 颗将星。', flavor: '运筹帷幄之中，决胜千里之外。' },
  { id: 'xiaohe', name: '萧何', dynasty: 'han', rarity: 'SR', points: 4, passive: ['steady'],
    text: '你的征兵上限 +1。', flavor: '镇国家，抚百姓，给馈饷。' },

  { id: 'zhugeliang', name: '诸葛亮', dynasty: 'sanguo', rarity: 'SSR', points: 6, passive: ['peek', 'steady'],
    text: '征兵时能看到牌库顶的下一张牌。你的征兵上限 +1。', flavor: '鞠躬尽瘁，死而后已。' },
  { id: 'simayi', name: '司马懿', dynasty: 'sanguo', rarity: 'SR', points: 5, onEnter: { k: 'steal', n: 3 },
    text: '登场：偷取对方 3 颗将星。', flavor: '鹰视狼顾。' },

  { id: 'fangxuanling', name: '房玄龄', dynasty: 'tang', rarity: 'SR', points: 5, passive: ['inspire'],
    text: '你前线所有武将攻击 +1。', flavor: '房谋杜断。' },
  { id: 'weizheng', name: '魏征', dynasty: 'tang', rarity: 'SR', points: 4, passive: ['heal'],
    text: '每回合开始，你的皇帝回复 1 点血。', flavor: '以人为镜，可以明得失。' },
];

const DESERTER = { id: 'deserter', name: '逃兵', type: 'junk', rarity: '—', points: 9, dynasty: null,
  text: '无法部署。回合结束时弃掉。', flavor: '被敌方说客混进来的逃兵。' };

// ---------- 无名小兵生成 ----------
const SURNAMES = '王李张刘陈杨赵黄周吴徐孙胡朱高林何郭马罗梁宋郑谢韩唐冯于董萧程曹袁邓许傅沈曾彭吕苏卢蒋蔡贾丁魏薛叶阎余潘杜戴夏钟汪田任姜范方石姚谭廖邹熊金陆郝孔白崔康毛邱秦江史顾侯邵孟龙万段'.split('');
const GIVEN = ['大', '二', '三', '四', '狗', '石', '虎', '牛', '黑', '平', '安', '福', '成', '武', '德', '山', '林', '顺', '喜', '根', '柱', '豹', '铁', '满', '旺', '勇', '贵', '禄', '庆', '春', '秋', '冬', '豆', '娃', '阿', '仲', '伯', '季'];
const OCCUPATIONS = {
  '枪': ['戟兵', '长枪手', '矛兵', '盾戟手', '刀盾兵'],
  '弓': ['弩手', '弓手', '射声士', '强弩手'],
  '骑': ['轻骑', '骑卒', '斥候骑', '游骑'],
};
const GENERAL_WISHES = ['想攒够军功回乡分田', '想再吃一口娘做的饼', '想活着回家', '盼着弟弟别被征兵', '想让村里人看得起',
  '想当上伍长', '想娶隔壁的阿秀', '想看看京城的样子', '想把欠的债还清', '想立功封爵', '想给老父亲养老送终', '想有一匹自己的马'];
const SCHOLAR_WISHES = ['想中举入仕', '想写一部传世之书', '想让主公听我一言', '想治好家乡的水患', '想让百姓吃饱饭', '想名留青史'];

// 无名文人的效果池
const NAMELESS_SCHOLAR_N = [
  { occ: '门客', onEnter: { k: 'stars', n: 1 }, text: '登场：获得 1 颗将星。' },
  { occ: '郎中', onEnter: { k: 'heal', n: 2 }, text: '登场：你的皇帝回复 2 点血。' },
];
const NAMELESS_SCHOLAR_R = [
  { occ: '军师', passive: ['steady'], text: '你的征兵上限 +1。' },
  { occ: '屯田吏', passive: ['farm'], text: '每回合开始，你获得 1 颗将星。' },
  { occ: '说客', onEnter: { k: 'rumor', n: 1 }, text: '登场：在对方牌库顶放入一张「逃兵」。' },
  { occ: '卜者', passive: ['peek'], text: '征兵时能看到牌库顶的下一张牌。' },
];

let uidCounter = 1;
const newUid = () => 'c' + (uidCounter++).toString(36) + Math.floor(Math.random() * 1e4).toString(36);
const pick = (arr, rng) => arr[Math.floor(rng() * arr.length)];

function nameFor(rng) {
  const s = pick(SURNAMES, rng);
  return rng() < 0.6 ? s + pick(GIVEN, rng) : s + pick(GIVEN, rng) + pick(GIVEN, rng);
}

// 点数分布：小兵 1~6 点，低点数更常见
function namelessPoints(rng) {
  const table = [1, 2, 2, 3, 3, 3, 4, 4, 4, 5, 5, 6];
  return pick(table, rng);
}

function genNamelessGeneral(dynKey, rng) {
  const dyn = DYNASTIES[dynKey];
  const troop = pick(['枪', '弓', '骑'], rng);
  const points = namelessPoints(rng);
  const rarity = rng() < 0.22 ? 'R' : 'N';
  let atk = Math.ceil(points / 2);
  let hp = Math.floor(points / 2) + 2;
  const keywords = [];
  if (troop === '枪') hp += 1;
  if (troop === '骑') { keywords.push('冲锋'); hp = Math.max(1, hp - 1); }
  if (troop === '弓') keywords.push('远射');
  if (rarity === 'R') {
    const roll = rng();
    if (roll < 0.4) { atk += 1; hp += 1; }
    else if (roll < 0.7) keywords.push('坚守');
    else keywords.push('破阵');
  }
  return {
    id: 'nameless_g', name: nameFor(rng), type: 'general', nameless: true, dynasty: dynKey, rarity, troop, points, atk, hp,
    keywords, text: '', subtitle: `${dyn.name}·${pick(dyn.places, rng)}·${pick(OCCUPATIONS[troop], rng)}`,
    flavor: '遗愿：' + pick(GENERAL_WISHES, rng),
  };
}

function genNamelessScholar(dynKey, rng) {
  const dyn = DYNASTIES[dynKey];
  const rarity = rng() < 0.3 ? 'R' : 'N';
  const eff = pick(rarity === 'R' ? NAMELESS_SCHOLAR_R : NAMELESS_SCHOLAR_N, rng);
  const points = rarity === 'R' ? 2 + Math.floor(rng() * 3) : 1 + Math.floor(rng() * 3);
  return {
    id: 'nameless_s', name: nameFor(rng), type: 'scholar', nameless: true, dynasty: dynKey, rarity, points,
    passive: eff.passive || [], onEnter: eff.onEnter || null, text: eff.text,
    subtitle: `${dyn.name}·${pick(dyn.places, rng)}·${eff.occ}`, flavor: '遗愿：' + pick(SCHOLAR_WISHES, rng),
  };
}

// 把卡牌定义变成一张对局里的卡（有独立 uid 和当前血量）
function instantiate(def) {
  const c = JSON.parse(JSON.stringify(def));
  c.uid = newUid();
  if (!c.type) c.type = NAMED_SCHOLARS.some(s => s.id === def.id) ? 'scholar' : 'general';
  if (c.type === 'general') {
    c.keywords = c.keywords || [];
    if (c.troop === '骑' && !c.keywords.includes('冲锋')) c.keywords.push('冲锋');
    if (c.troop === '弓' && !c.keywords.includes('远射')) c.keywords.push('远射');
    c.base = { atk: c.atk, hp: c.hp };
    c.maxHp = c.hp;
  }
  if (c.type === 'scholar') { c.passive = c.passive || []; c.onEnter = c.onEnter || null; }
  if (!c.subtitle && c.dynasty) {
    c.subtitle = `${DYNASTIES[c.dynasty].name}·${c.type === 'scholar' ? '名士' : '名将'}`;
  }
  return c;
}

const NAMED = [...NAMED_GENERALS.map(g => ({ ...g, type: 'general' })), ...NAMED_SCHOLARS.map(s => ({ ...s, type: 'scholar' }))];

// 初版卡组：本朝名将名士 + 本朝无名小兵 + 少量其他朝代的小兵，共 30 张
function buildDeck(emperor, rng = Math.random) {
  const own = emperor.dynasty;
  const others = DYN_KEYS.filter(k => k !== own);
  const deck = [];
  NAMED.filter(c => c.dynasty === own).forEach(c => deck.push(instantiate(c)));      // 5
  for (let i = 0; i < 13; i++) deck.push(instantiate(genNamelessGeneral(own, rng)));  // 13
  for (let i = 0; i < 4; i++) deck.push(instantiate(genNamelessScholar(own, rng)));   // 4
  for (let i = 0; i < 6; i++) deck.push(instantiate(genNamelessGeneral(pick(others, rng), rng))); // 6
  for (let i = 0; i < 2; i++) deck.push(instantiate(genNamelessScholar(pick(others, rng), rng))); // 2
  return shuffle(deck, rng);
}

function shuffle(arr, rng = Math.random) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

module.exports = {
  DYNASTIES, DYN_KEYS, EMPERORS, KEYWORDS, NAMED, NAMED_GENERALS, NAMED_SCHOLARS, DESERTER,
  instantiate, buildDeck, shuffle, genNamelessGeneral, genNamelessScholar,
};
