"""批量自动对局：每个变体跑 N 局（不同随机种子），汇总结果。
用法：python3 run.py [每变体局数=100]  →  results/summary.json、results/summary.md"""
import json, os, sys, time, statistics as st
from collections import Counter
from multiprocessing import Pool
import engine as E, ai

HIST = {'马当': 3, '湖口': 4, '九江': 7, '瑞昌': 11, '广济': 13, '田家镇': 16, '六安': 12, '信阳': 18, '武汉': 20}
VARIANTS = {
    '基准': dict(),
    '书面规则(无滩头/要塞补给)': dict(opts={'beach_supply': False, 'fort_supply': False}),
    '日方积极(要点2:1就打)': dict(jstyle='bold'),
    '中方谨慎(3:1才反击)': dict(cstyle='cautious'),
    '中方积极(3:2就反击)': dict(cstyle='bold'),
    '预备全调': dict(reserves='all'),
    '不调预备': dict(reserves='none'),
    '诊断:中方不反击': dict(cstyle='nocounter'),
    '诊断:中方原地不动': dict(cstyle='static'),
}


def one(args):
    name, seed = args; v = VARIANTS[name]
    t = time.time()
    g = E.Game(seed, opts=v.get('opts'))
    try:
        r = g.play(ai.JapanAI(v.get('jstyle', 'normal'), v.get('reserves', 'auto')), ai.ChinaAI(v.get('cstyle', 'normal')))
    except Exception as e:
        import traceback
        return dict(variant=name, seed=seed, error=traceback.format_exc())
    r['variant'] = name; r['sec'] = time.time() - t
    if r['wuhan']: r['events']['武汉'] = r['wuhan']
    r['combat_cols'] = Counter('%s %s' % (c['aside'], E.COLS[c['fin']]) for c in g.combats)
    return r


def summarize(rs):
    out = {}
    for name in VARIANTS:
        R = [r for r in rs if r['variant'] == name and 'error' not in r]
        errs = [r for r in rs if r['variant'] == name and 'error' in r]
        if not R: continue
        n = len(R); bands = Counter(r['band'].replace('（突然胜利）', '') for r in R)
        vp = [r['vp'] for r in R]
        ev = {}
        for k, h in HIST.items():
            ts = [r['events'][k] for r in R if k in r['events']]
            ev[k] = dict(hist=h, pct=round(100 * len(ts) / n), median=st.median(ts) if ts else None)
        stats = Counter()
        for r in R: stats.update(r['stats'])
        out[name] = dict(
            n=n, errors=len(errs), bands={b: round(100 * c / n) for b, c in bands.items()},
            sudden=round(100 * sum(r['sudden'] for r in R) / n),
            sudden_J=round(100 * sum(r['band'].startswith('J') and r['sudden'] for r in R) / n),
            vp=dict(mean=round(st.mean(vp), 1), p10=sorted(vp)[n // 10], median=st.median(vp), p90=sorted(vp)[n * 9 // 10]),
            lossJ=round(st.mean(r['lossJ'] for r in R), 1), lossC=round(st.mean(r['lossC'] for r in R), 1),
            jDead=round(st.mean(r['jDead'] for r in R), 2), events=ev,
            per_game={k: round(v / n, 2) for k, v in sorted(stats.items())},
            sec=round(st.mean(r['sec'] for r in R), 2),
            err_sample=errs[0]['error'] if errs else None)
    return out


def md(S):
    L = ['# 自动对局汇总', '']
    names = list(S)
    L.append('| 变体 | 局数 | 日大胜 | 日小胜 | 平局 | 中小胜 | 中大胜 | 突然胜利 | 胜利点中位 | 日损 | 中损 |')
    L.append('|' + '---|' * 11)
    for k in names:
        s = S[k]; b = s['bands']
        L.append('| %s | %d | %s | %s | %s | %s | %s | %d%% | %s | %s | %s |' % (
            k, s['n'], *('%d%%' % b.get(x, 0) for x in ('J大胜', 'J小胜', '平局', 'C小胜', 'C大胜')), s['sudden'],
            s['vp']['median'], s['lossJ'], s['lossC']))
    L += ['', '## 事件回合（中位数；括号内为发生比例）', '', '| 变体 | ' + ' | '.join('%s(史%d)' % (k, h) for k, h in HIST.items()) + ' |',
          '|' + '---|' * (len(HIST) + 1)]
    for k in names:
        ev = S[k]['events']
        L.append('| %s | ' % k + ' | '.join('%s(%d%%)' % (ev[e]['median'] if ev[e]['median'] is not None else '—', ev[e]['pct']) for e in HIST) + ' |')
    return '\n'.join(L) + '\n'


if __name__ == '__main__':
    N = int(sys.argv[1]) if len(sys.argv) > 1 else 100
    only = sys.argv[2].split(',') if len(sys.argv) > 2 else list(VARIANTS)
    jobs = [(v, s) for v in only for s in range(1, N + 1)]
    t = time.time()
    with Pool(os.cpu_count()) as p: rs = p.map(one, jobs, chunksize=4)
    S = summarize(rs)
    os.makedirs(os.path.join(E.HERE, 'results'), exist_ok=True)
    json.dump(S, open(os.path.join(E.HERE, 'results', 'summary.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    json.dump(rs, open(os.path.join(E.HERE, 'results', 'games.json'), 'w', encoding='utf-8'), ensure_ascii=False, default=dict)
    open(os.path.join(E.HERE, 'results', 'summary.md'), 'w', encoding='utf-8').write(md(S))
    print(md(S)); print('用时 %.0f 秒，%d 局，出错 %d 局' % (time.time() - t, len(rs), sum('error' in r for r in rs)))
