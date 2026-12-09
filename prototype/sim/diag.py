import sys, engine as E, ai
def run_to(seed, T):
    g=E.Game(seed); g.index()
    J,C=ai.JapanAI(),ai.ChinaAI(); g.aiJ,g.aiC=J,C; C.setup(g); J.setup(g)
    for t in range(1,T+1):
        g.turn=t; g.play_turn()
    return g
def show(g, ids):
    J=g.aiJ; g.index(); g.air={'J':4,'C':1}; g.fleets_free=2; sup=g.supply('J'); ez=g.zoc('C')
    for uid in ids:
        u=g.units[uid]
        if len(u.loc)!=4: continue
        obj=J.objective(g,u); tgt=J.target(g,u,obj,g.reach(u))
        print(uid,u.loc,'eff',u.eff,'obj',obj,E.TOWNS.get(obj),'tgt',tgt,[x.id+str(x.eff) for x in g.occ(tgt)],'inZOC',u.loc in ez,'oos',u.oos)
        rm=g.reach(u,ezoc=ez)
        adj=[n for n in E.nbrs(tgt) if E.land(n) and not E.yz(n,tgt)]
        print('   tgt nbrs:',[(n,E.TERR[n],'R' if n in rm else '-', 'Z' if n in ez else '', [x.id for x in g.occ(n)]) for n in adj])
        print('   best', sorted((round(J.score(g,u,h,tgt,sup)+c*0.01,2),h) for h,c in rm.items() if g.stack_ok(h,u.steps,1))[:3])
if __name__=='__main__':
    g=run_to(int(sys.argv[1]), int(sys.argv[2])); show(g, sys.argv[3].split(','))
