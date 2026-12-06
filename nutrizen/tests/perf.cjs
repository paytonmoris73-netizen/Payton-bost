// Perf probe: node nutrizen/tests/perf.cjs [url]. Reports frame times while scrolling and click->paint latency at 4x CPU throttle.
const {chromium}=require('playwright');
(async()=>{const url=process.argv[2]||'http://localhost:8123/';const b=await chromium.launch();
const p=await b.newPage({viewport:{width:390,height:844}});const cdp=await p.context().newCDPSession(p);await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
await p.goto(url);await p.waitForSelector('.screen');
const frames=async(sel)=>p.evaluate(sel=>new Promise(res=>{const el=document.querySelector(sel);const ts=[];let y=0,t0=performance.now();const max=el.scrollHeight-el.clientHeight;
 function f(t){ts.push(t);y+=14;el.scrollTop=y%(max||1);if(t-t0<2000)requestAnimationFrame(f);else{const d=ts.slice(1).map((x,i)=>x-ts[i]);d.sort((a,b)=>a-b);res({frames:d.length,fps:Math.round(d.length/2),p50:+d[d.length>>1].toFixed(1),p95:+d[Math.floor(d.length*.95)].toFixed(1),slow:d.filter(x=>x>33).length})}}requestAnimationFrame(f)}),sel);
const lat=async(sel)=>p.evaluate(sel=>new Promise(res=>{const el=document.querySelector(sel);const t=performance.now();el.click();requestAnimationFrame(()=>requestAnimationFrame(()=>res(+(performance.now()-t).toFixed(1))))}),sel);
const out={};
for(const v of['home','plan','recipes','progress']){await p.click(`.nav [data-v=${v}]`);await p.waitForTimeout(500);out['scroll '+v]=await frames('#view')}
await p.click('.nav [data-v=plan]');await p.waitForTimeout(400);out['click: toggle meal']=await lat('.chk');out['click: toggle meal again']=await lat('.chk');
await p.click('.nav [data-v=home]');await p.waitForTimeout(400);out['click: water']=await lat('[data-act=water]');
const times=[];for(const v of['recipes','plan','progress','home','recipes']){times.push(v+':'+await lat(`.nav [data-v=${v}]`))}out['tab switch ms']=times.join(' ');
await p.click('.nav [data-v=recipes]');await p.waitForTimeout(400);out['click: favourite']=await lat('.fav');
out['dom nodes (recipes)']=await p.evaluate(()=>document.querySelectorAll('*').length);
out['blur layers (home)']=await (async()=>{await p.click('.nav [data-v=home]');return p.evaluate(()=>[...document.querySelectorAll('*')].filter(e=>{const s=getComputedStyle(e);return s.backdropFilter!=='none'&&s.backdropFilter!==''}).length)})();
for(const [k,v] of Object.entries(out))console.log(k.padEnd(24),typeof v==='object'?JSON.stringify(v):v);await b.close()})()
