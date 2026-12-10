# 把 prototype/design/posters/*.dc.html 打包成 game/posters.js（id 加前缀，动态字段换成 {{X}}）
import re,json,sys,os
D=os.path.dirname(os.path.abspath(__file__))+'/..'
OUT=sys.argv[1] if len(sys.argv)>1 else D+'/../../digital/game/posters.js'
ORDER=[('Main','武汉会战','C'),('Defend','保卫大武汉','C'),('Hatch','壮士从军','C'),('Four','寸土必争','C'),('Green','人人上阵','C'),('Ochre','江防坚固','C'),('Cover','画刊 · 保卫武汉的人','C'),('Madang','马当—九江','C'),('JpRiver','第十一军 溯江','J'),('JpMount','第二军 越大别山','J'),('Extra','号外','N'),('EndCN','结局 · 中方胜','N'),('EndJP','结局 · 日方胜','N')]
SUB={
 'Extra':[('九江失守','{{H}}'),('第十三回合 · 七月二十六日','{{D}}'),('敌波田支队与第一〇六师团合围九江，守军血战三昼夜后奉令转移','{{S}}'),('日方胜利点 十八','{{V}}'),('第十三回合 / 共二十回合','{{T}}')],
 'EndCN':[('中方胜利 · 战局终','{{W}}'),('第二十回合','{{T}}'),('>大胜<','>{{S}}<')],
 'EndJP':[('昭和十三年十月二十五日 · 戰局終','{{D}}')],
}
html={}
for k,_,_ in ORDER:
    s=open(f'{D}/{k}.dc.html',encoding='utf8').read()
    body=s[s.index('</helmet>')+9:s.index('</x-dc>')].strip()
    ids=set(re.findall(r'id="([^"]+)"',body))
    for i in sorted(ids,key=len,reverse=True):
        body=re.sub(r'(id=")'+re.escape(i)+'"',r'\g<1>'+k+'-'+i+'"',body)
        body=body.replace(f'url(#{i})',f'url(#{k}-{i})').replace(f'href="#{i}"',f'href="#{k}-{i}"')
    for a,b in SUB.get(k,[]):
        assert a in body,(k,a); body=body.replace(a,b)
    if k=='Extra':
        i0=body.index('<p style="margin: 0 0 6px">【本报讯】'); i1=body.index('</div>',i0)
        body=body[:i0]+'{{B}}'+body[i1:]
    body=re.sub(r'>\s+<','><',body)
    html[k]=body
fonts='https://fonts.googleapis.com/css2?family=Noto+Serif+SC:wght@600;900&family=Noto+Sans+SC:wght@900&family=Shippori+Mincho+B1:wght@700;800&family=Noto+Serif+JP:wght@700;900&family=Dela+Gothic+One&display=swap'
js='/* 武汉会战 海报（由 prototype/design/posters/gen/build_posters_js.py 生成，勿手改） */\n'
js+='window.WHP={fonts:'+json.dumps(fonts)+',order:'+json.dumps([[k,t,s] for k,t,s in ORDER],ensure_ascii=False)+',html:'+json.dumps(html,ensure_ascii=False)+'};\n'
js+=r'''
WHP.fill=function(k,v){return WHP.html[k].replace(/\{\{(\w)\}\}/g,function(_,x){return v&&v[x]!=null?v[x]:'';});};
WHP.node=function(k,v){
  var box=document.createElement('div');box.className='whp';box.dataset.k=k;
  var inner=document.createElement('div');inner.className='whp-in';inner.innerHTML=WHP.fill(k,v);box.appendChild(inner);
  var fit=function(){var w=box.clientWidth;if(w)inner.style.transform='scale('+(w/600)+')';};
  if(window.ResizeObserver){var ro=new ResizeObserver(fit);ro.observe(box);}
  requestAnimationFrame(fit);return box;
};
(function(){if(document.getElementById('whp-fonts'))return;var l=document.createElement('link');l.id='whp-fonts';l.rel='stylesheet';l.href=WHP.fonts;document.head.appendChild(l);
var st=document.createElement('style');st.textContent='.whp{position:relative;aspect-ratio:600/860;overflow:hidden;width:100%}.whp-in{position:absolute;left:0;top:0;width:600px;height:860px;transform-origin:0 0}';document.head.appendChild(st);})();
'''
open(OUT,'w',encoding='utf8').write(js)
print(OUT,len(js))
