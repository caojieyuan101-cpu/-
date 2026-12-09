"""把 Python 引擎用的地图图和开局部队导出成 digital/game/rules.json，供网页版 JS 引擎用。"""
import json, os
import engine as E

HERE = os.path.dirname(os.path.abspath(__file__))
D = json.load(open(os.path.join(HERE, '..', 'digital', 'data.json'), encoding='utf-8'))
disp = {u['id']: u for u in D['units']}
g = E.Game(0)
units = []
for u in g.units.values():
    o = {s: getattr(u, s) for s in E.Unit.__slots__}
    d = disp.get(u.id, {})
    o['size'] = d.get('size', ''); o['aff'] = d.get('aff', u.army if u.side == 'J' else u.fac)
    units.append(o)
G = E.G
rails = [e for e, n in G['rails'].items() if n in ('平汉', '粤汉')] + ['0619,0721']
out = dict(terr=G['terr'], roads=G['roads'], rails=rails, rivers=G['rivers'], yangtze=G['yangtze'],
           bank={h: sorted(v) for h, v in G['bank'].items()}, towns={h: v[0] for h, v in G['towns'].items()},
           units=units, values={'%s%s' % k: v for k, v in E.VALUES.items()})
p = os.path.join(HERE, '..', 'digital', 'game', 'rules.json')
json.dump(out, open(p, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(p, os.path.getsize(p), len(units))
