const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1400, height: 1000 }, deviceScaleFactor: 2 });
  await p.goto('file:///home/user/design/project/Counters.dc.html');
  await p.waitForTimeout(3500);
  await p.screenshot({ path: '/home/user/design/shots/Counters.png' });
  const clips = process.argv.slice(2);
  for (let i=0;i<clips.length;i++){ const [x,y,w,h]=clips[i].split(',').map(Number);
    await p.screenshot({ path: `/home/user/design/shots/Counters_crop${i}.png`, clip:{x,y,width:w,height:h} }); }
  await b.close();
})();
