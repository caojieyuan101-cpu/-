import sys, time, engine as E, ai
t=time.time()
g=E.Game(int(sys.argv[1]) if len(sys.argv)>1 else 1)
r=g.play(ai.JapanAI(), ai.ChinaAI())
print(time.time()-t)
for k,v in r.items(): print(k, v)
