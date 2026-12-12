#!/bin/sh
# 整改第四期 美4：重做面板正文字体 serif-m.woff2（Noto Serif SC 500，只留页面用到的字）。
# 加了新汉字以后跑一遍：sh tools/make_fonts.sh（要 pip install fonttools brotli，能上 fonts.googleapis.com）
# 标题用的 WHSerif（700/900）内嵌在 index.html 里；缺字时照 index.html 里 unicode-range 那几条补（同样从下面下载的字体取子集）。
set -e
cd "$(dirname "$0")/../game"
T=/tmp/nf; mkdir -p $T
python3 - <<'PY'
import re
s=open('index.html',encoding='utf8').read(); s=re.sub(r'base64,[A-Za-z0-9+/=]+','',s)
for f in ['engine.js','ai.js','rules.json','data.json']: s+=open(f,encoding='utf8').read()
cj=sorted(set(c for c in s if 0x2000<=ord(c)<0x10000 and not 0xd800<=ord(c)<=0xdfff and not 0x2500<=ord(c)<0x2c00))
open('/tmp/nf/all.txt','w').write(''.join(chr(i) for i in range(32,127))+''.join(cj))
PY
U=$(curl -s "https://fonts.googleapis.com/css2?family=Noto+Serif+SC:wght@500" | grep -o 'https://[^)]*' | head -1)
curl -s "$U" -o $T/s500.ttf
pyftsubset $T/s500.ttf --text-file=$T/all.txt --flavor=woff2 --output-file=serif-m.woff2 --layout-features='*' --no-hinting
ls -l serif-m.woff2
