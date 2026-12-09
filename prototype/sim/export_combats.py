"""导出若干局的战斗快照，给电子测试桌的界面测试做对照（同一场战斗两边算出的比例、移栏要一样）。"""
import json, os, engine as E, ai
out = []
for seed in range(1, 31):
    g = E.Game(seed); g.play(ai.JapanAI(), ai.ChinaAI())
    for c in g.combats:
        col, sh, fin = c['col'], c['shifts'], c['fin']
        out.append(dict(seed=seed, target=c['target'], snap=c['snap'], A=c['A'], col=col, shifts=sh))
json.dump(out, open(os.path.join(E.HERE, 'results', 'combats_sample.json'), 'w', encoding='utf-8'), ensure_ascii=False)
print(len(out), '场战斗')
