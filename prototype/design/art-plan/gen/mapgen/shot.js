const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1600, height: 1000 } });
  await p.goto('file:///home/user/design/project/Map.dc.html');
  await p.waitForTimeout(4000);
  await p.screenshot({ path: '/home/user/design/shots/Map.png' });
  const clips = process.argv.slice(2);
  for (let i=0;i<clips.length;i++){ const [x,y,w,h]=clips[i].split(',').map(Number);
    await p.screenshot({ path: `/home/user/design/shots/Map_z${i}.png`, clip:{x,y,width:w,height:h} }); }
  await b.close();
})();
