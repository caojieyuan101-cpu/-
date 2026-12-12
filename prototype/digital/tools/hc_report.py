# 汇总 hc_batch.js 的输出：中位胜利点、日胜/平/中胜、突然胜利、损失、歼师团
import json, statistics as S, sys
from collections import Counter
for f in sys.argv[1:]:
    rs=json.load(open(f)); vs=[r['vp'] for r in rs]; c=Counter()
    for r in rs: c['=' if r['band']=='平局' else r['band'][:1]]+=1
    sud=Counter(r['band'][:1] for r in rs if r['sudden'])
    ns=[r['vp'] for r in rs if not r['sudden']]
    print(f'{f:12s} 中位{S.median(vs):5} 四分位{[round(x,1) for x in S.quantiles(vs,n=4)]} 日胜{c["J"]:3} 平{c["="]:3} 中胜{c["C"]:3} 突然{dict(sud)} 非突然局中位{S.median(ns) if ns else "-"} 国损{S.mean(r["lossC"] for r in rs):5.1f} 日损{S.mean(r["lossJ"] for r in rs):5.1f} 歼师团{S.mean(r["jDead"] for r in rs):.2f}')
