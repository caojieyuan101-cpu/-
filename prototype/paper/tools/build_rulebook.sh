#!/bin/sh
# 规则书第3版一键生成。需要：digital/game 下开 http.server 8766；字体在 $RB_FONTS（默认 /tmp/rbfonts，Google Fonts 下载 f0-f6.ttf 与海报字体 posterfonts.css）。
set -e; cd "$(dirname "$0")"
node rb2_map.js && node rb3_assets.js && node rb_moves.js
node -e "const WH=require('../../digital/game/engine.js');WH.init(require('../../digital/game/rules.json'));require('fs').writeFileSync('../build/rulebook/cards.json',JSON.stringify({cards:Object.entries(WH.CARDS).map(([k,v])=>({k,side:v.side,name:v.name,n:v.n,win:v.win,when:v.when,text:v.text,hist:v.hist,vp:v.vp})),traits:WH.TRAITS.map(x=>({k:x.k,name:x.name,text:x.text,hist:x.hist}))}))"
node -e "const WH=require('../../digital/game/engine.js');WH.init(require('../../digital/game/rules.json'));require('fs').writeFileSync('../build/rulebook/enh.json',JSON.stringify({leaders:WH.LEADERS,fireT:WH.FIRE_T,fireCols:WH.FIRE_COLS,hqR:WH.HQ_R,demoMax:WH.DEMO_MAX,demoTurn:WH.DEMO_TURN,fogRange:WH.FOG_RANGE,navf:WH.NAVF,airf:WH.AIRF}))"
mkdir -p ../build/rulebook/img/portraits && cp ../../../leaders/portraits/*.svg ../build/rulebook/img/portraits/
python3 -c "from PIL import Image;import glob
for f in glob.glob('../build/rulebook/img/*.png'): Image.open(f).convert('RGB').save(f[:-4]+'.jpg',quality=86)"
python3 make_rulebook.py && node print_rulebook.js
