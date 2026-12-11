"""生成 leaders/leaders.html：将领算子、场外长官牌、档案卡样式（自包含，内嵌头像 SVG）。"""
import json, os, re, html
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
D = json.load(open(os.path.join(ROOT, 'leaders.json'), encoding='utf-8'))
def svg(i, cls=''):
    s = open(os.path.join(ROOT, 'portraits', i + '.svg'), encoding='utf-8').read()
    s = re.sub(r'<svg ([^>]*?) width="200" height="240"', r'<svg \1 class="pt %s"' % cls, s, count=1)
    return s
def uniq(i, k, s):  # 同一头像多次内嵌时让 id 不冲突
    return s.replace(f'r{i}"', f'r{i}{k}"').replace(f'g{i}"', f'g{i}{k}"').replace(f'f{i}"', f'f{i}{k}"').replace(f'b{i}"', f'b{i}{k}"') \
            .replace(f'#r{i})', f'#r{i}{k})').replace(f'#g{i})', f'#g{i}{k})').replace(f'#f{i})', f'#f{i}{k})').replace(f'#b{i})', f'#b{i}{k})')
e = html.escape
def counter(L, k, back=False):
    nm = L.get('short', L['name'])
    side = L['side'].lower()
    return f'''<div class="ctr {side}{' back' if back else ''}">
  <div class="bar"><span>{e(L['unit'].split('（')[0])}</span><span class="hq">司令部</span></div>
  <div class="ph">{uniq(L['id'], k, svg(L['id']))}</div>
  <div class="nm">{e(nm)}</div>
  <div class="rad" title="指挥半径">{L['radius']}</div>
  {'<div class="stamp">已后撤<br><small>半径失效</small></div>' if back else ''}
</div>'''
def plaque(L, k):
    sk = L['skill']
    return f'''<div class="plq {L['side'].lower()}">
  <div class="ph">{uniq(L['id'], k, svg(L['id']))}</div>
  <div class="tx"><div class="post">{e(L['post'])}</div><div class="nm">{e(L['name'])}</div>
  <div class="sk"><b>{e(sk['name'])}</b> · {e(sk['uses'])}</div></div>
</div>'''
def card(L, k):
    sk = L['skill']
    src = ''.join(f'<li>{"<a href=%s>%s</a>" % (e(s), e(re.sub(r"^https?://(www\.|m\.)?", "", s)[:42])) if s.startswith("http") else e(s)}</li>' for s in L['sources'])
    meta = f"指挥半径 {L['radius']} 格" if L['radius'] else '场外 · 不上地图'
    arr = f"第{L['arrive']}回合登场" if L['arrive'] and L['arrive'] > 1 else ('开局前' if L['arrive'] == 0 else '开局在场')
    if L.get('until'): arr = f"第{L['arrive']}–{L['until']}回合"
    need = f'<div class="need">条件：{e(sk["need"])}</div>' if sk.get('need') else ''
    chk = f'<div class="chk">待核：{e(L["check"])}</div>' if L.get('check') else ''
    ev = f'<div class="need">事件：{e(L["event"])}</div>' if L.get('event') else ''
    return f'''<article class="card {L['side'].lower()}">
  <header><span class="org">{'大日本帝国陆军' if L['side']=='JP' else '国民革命军'} · 将领档案</span><span class="no">No.{k:02d}</span></header>
  <div class="top">
    <div class="ph">{uniq(L['id'], 'c', svg(L['id']))}</div>
    <div class="id"><div class="nm">{e(L['name'])}</div>{'<div class="kana">'+e(L['kana'])+'</div>' if L.get('kana') else ''}
      <div class="post">{e(L['post'])}</div>
      <table><tr><th>所属</th><td>{e(L['unit'])}</td></tr><tr><th>生卒</th><td>{e(L['life'])}</td></tr>
      <tr><th>指挥</th><td>{meta}</td></tr><tr><th>登场</th><td>{arr}</td></tr></table></div>
  </div>
  <section class="skill"><div class="sh"><span class="skn">{e(sk['name'])}</span><span class="use">{e(sk['uses'])}</span></div>
    {need}<p>{e(sk['effect'])}</p>
    <div class="tc"><div><b>取舍</b>{e(sk['tradeoff'])}</div><div><b>反制</b>{e(sk['counter'])}</div></div></section>
  {ev}
  <section class="bio"><h4>史实</h4><p>{e(L['bio'])}</p>{chk}<ul class="src">{src}</ul></section>
</article>'''
LS = D['leaders']
onmap = [L for L in LS if L['role'] == 'map']; off = [L for L in LS if L['role'] == 'offmap']
page = f'''<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8"><title>武汉会战1938 · 将领算子与档案卡</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Serif+SC:wght@500;700;900&display=swap">
<style>
:root{{--paper:#f4eedd;--paper2:#e9dfc4;--kraft:#d6c7a1;--ink:#24201a;--ink2:#5c5446;--ink3:#8c8270;--red:#a8352a;--jA:#e0b43a;--jB:#ecca6e;--cA:#2d5d9f;--cB:#4777b8;--brass:#b8913a;--line:#cbbd97}}
*{{box-sizing:border-box}} body{{margin:0;background:#2a2620 radial-gradient(circle at 30% 20%,#3a342b,#1d1a16);font-family:'Noto Serif SC','WenQuanYi Zen Hei',serif;color:var(--ink);padding:28px}}
h1{{color:#e8e1cc;font-weight:900;letter-spacing:.12em;margin:0 0 4px}} .lead{{color:#a7a08c;margin:0 0 22px;font-size:14px}}
h2{{color:#e8e1cc;font-size:17px;letter-spacing:.2em;border-bottom:1px solid #4a443a;padding-bottom:6px;margin:30px 0 14px}}
.row{{display:flex;flex-wrap:wrap;gap:18px;align-items:flex-start}} .pt{{display:block;width:100%;height:auto}}
/* 地图算子：硬纸板，日黄中蓝 */
.ctr{{position:relative;width:92px;height:104px;border-radius:5px;padding:3px;box-shadow:0 1px 0 #0006,2px 3px 0 #00000055,0 0 0 1px #0007 inset}}
.ctr.jp{{background:linear-gradient(#ecca6e,#e0b43a)}} .ctr.cn{{background:linear-gradient(#5f86bf,#2d5d9f)}}
.ctr .bar{{display:flex;justify-content:space-between;font-size:9px;font-weight:700;padding:0 2px 2px;line-height:11px}}
.ctr.jp .bar{{color:#fff;background:var(--red);margin:-3px -3px 3px;padding:2px 5px;border-radius:5px 5px 0 0}} .ctr.cn .bar{{color:#fff}}
.ctr .ph{{height:62px;overflow:hidden;border:1.5px solid var(--ink);background:var(--paper)}} .ctr .ph svg{{width:150%;margin:-24px 0 0 -25%}}
.ctr .nm{{text-align:center;font-weight:900;font-size:13px;margin-top:3px;letter-spacing:.06em;white-space:nowrap}} .ctr.cn .nm{{color:#fff}}
.ctr .rad{{position:absolute;right:-7px;bottom:-7px;width:24px;height:24px;border-radius:50%;background:var(--paper);border:2px solid var(--ink);font-weight:900;font-size:13px;display:grid;place-items:center}}
.ctr.back{{filter:grayscale(.75) brightness(.9)}} .ctr .stamp{{position:absolute;inset:30px 6px auto;transform:rotate(-12deg);border:2px solid var(--red);color:var(--red);background:#f4eeddcc;text-align:center;font-weight:900;font-size:14px;line-height:15px;padding:3px 0}}
.ctr .stamp small{{font-size:9px}}
.scale{{display:flex;gap:10px;align-items:flex-end}} .scale .ctr.s{{transform:scale(.62);transform-origin:left bottom;margin-right:-34px}}
.cap{{color:#a7a08c;font-size:12px;margin-top:6px;max-width:520px;line-height:1.7}}
/* 场外长官牌 */
.plq{{display:flex;width:300px;background:var(--paper);border:1px solid var(--line);box-shadow:0 2px 0 #0005;border-left:8px solid var(--cA)}} .plq.jp{{border-left-color:var(--jA)}}
.plq .ph{{width:78px;flex:none;border-right:1px solid var(--line)}} .plq .tx{{padding:8px 10px}} .plq .post{{font-size:11px;color:var(--ink2)}} .plq .nm{{font-size:19px;font-weight:900;letter-spacing:.08em}}
.plq .sk{{font-size:12px;margin-top:4px;color:var(--ink2)}} .plq .sk b{{color:var(--red)}}
/* 档案卡 */
.cards{{display:grid;grid-template-columns:repeat(auto-fill,minmax(360px,1fr));gap:20px}}
.card{{background:var(--paper);background-image:linear-gradient(transparent 31px,#cbbd9733 32px);background-size:100% 32px;border:1px solid var(--line);padding:14px 16px 12px;box-shadow:0 3px 0 #0006;position:relative}}
.card::before{{content:'';position:absolute;top:-6px;left:24px;width:60px;height:14px;background:#d6c7a1cc;transform:rotate(-3deg)}}
.card header{{display:flex;justify-content:space-between;font-size:11px;color:var(--ink3);letter-spacing:.2em;border-bottom:2px solid var(--ink);padding-bottom:4px}}
.card .no{{font-family:monospace;letter-spacing:0}}
.top{{display:flex;gap:12px;margin-top:10px}} .top .ph{{width:112px;flex:none;box-shadow:2px 2px 0 #0003}}
.id .nm{{font-size:26px;font-weight:900;letter-spacing:.1em;line-height:1.1}} .kana{{font-size:11px;color:var(--ink3)}} .id .post{{font-size:13px;color:var(--red);font-weight:700;margin:3px 0 6px}}
.id table{{border-collapse:collapse;font-size:12px}} .id th{{color:var(--ink3);font-weight:500;text-align:left;padding:1px 8px 1px 0;white-space:nowrap}} .id td{{padding:1px 0}}
.skill{{margin-top:12px;border:1.5px solid var(--ink);padding:8px 10px;background:#fffaf0}}
.card.jp .skill{{border-top:5px solid var(--jA)}} .card.cn .skill{{border-top:5px solid var(--cA)}}
.sh{{display:flex;justify-content:space-between;align-items:baseline}} .skn{{font-size:17px;font-weight:900;letter-spacing:.12em}} .use{{font-size:11px;color:var(--ink2);border:1px solid var(--ink3);padding:0 5px}}
.skill p{{margin:6px 0;font-size:13px;line-height:1.65}} .need{{font-size:12px;color:var(--ink2);margin-top:4px}}
.tc{{display:grid;grid-template-columns:1fr 1fr;gap:8px;font-size:12px;line-height:1.55}} .tc b{{display:block;font-size:11px;color:var(--red);letter-spacing:.2em}}
.bio h4{{margin:10px 0 2px;font-size:12px;letter-spacing:.3em;color:var(--ink3)}} .bio p{{margin:0;font-size:12.5px;line-height:1.7}}
.chk{{margin-top:6px;font-size:11.5px;color:var(--red);border:1px dashed var(--red);padding:4px 6px}}
.src{{margin:6px 0 0;padding-left:16px;font-size:10.5px;color:var(--ink3)}} .src a{{color:var(--ink3)}}
</style></head><body>
<h1>武汉会战1938 · 将领</h1>
<p class="lead">双方共12人：地图上7个司令部算子（指挥半径3格），场外5位长官。头像为自绘木刻风示意插画，不是照片肖像。素材阶段，未接入规则。</p>
<h2>一 · 地图司令部算子</h2>
<div class="row">{''.join(counter(L, f'm{n}') for n, L in enumerate(onmap))}</div>
<div class="row" style="margin-top:22px">
  <div><div class="scale">{counter(onmap[4], 'sA')}{counter(onmap[0], 'sB', back=True)}</div>
  <div class="cap">正面：上条写所属兵团/军，中间头像，下写姓名，右下圆标是指挥半径。背面（灰）：司令部所在格失守后翻面，“已后撤”，下回合半径失效。与普通部队算子同色系（日黄、中蓝），但用头像代替兵种符号，一眼能分出来。</div></div>
</div>
<h2>二 · 场外长官牌（侧栏）</h2>
<div class="row">{''.join(plaque(L, f'p{n}') for n, L in enumerate(off))}</div>
<p class="cap">白崇禧牌是李宗仁牌的背面：第6回合翻成白崇禧，第14回合翻回。</p>
<h2>三 · 将领档案卡</h2>
<div class="cards">{''.join(card(L, n+1) for n, L in enumerate(LS))}</div>
</body></html>'''
open(os.path.join(ROOT, 'leaders.html'), 'w', encoding='utf-8').write(page)
print('ok')
