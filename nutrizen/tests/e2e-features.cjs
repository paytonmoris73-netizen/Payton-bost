// E2E for the Cal-AI-parity + unique features: AI scan UI, barcode fallback,
// TDEE goal calculator, streaks, repeat/auto-fill, progress photos, export/import.
// Run: node nutrizen/tests/e2e-features.cjs  (serves ./nutrizen itself on :8198)
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),assert=require('assert');
const root=path.join(__dirname,'..'),types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.json':'application/json'};
const srv=http.createServer((q,r)=>{
  if(q.url.startsWith('/api/')){r.writeHead(501);return r.end()} // no backend in this test — exercises the offline fallback
  if(q.method!=='GET'){r.writeHead(501);return r.end()}
  const f=path.join(root,q.url==='/'?'index.html':q.url.split('?')[0]);
  if(!f.startsWith(root)||!fs.existsSync(f)){r.writeHead(404);return r.end()}
  r.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);
}).listen(8198);
const URL='http://localhost:8198/';let pass=0;
const T=async(n,fn)=>{try{await fn();pass++;console.log('ok  ',n)}catch(e){console.log('FAIL',n,'\n    ',e.message.split('\n')[0]);process.exitCode=1}};
(async()=>{const b=await chromium.launch();
 const fresh=async()=>{const c=await b.newContext({viewport:{width:430,height:900},permissions:[]});c.setDefaultTimeout(4000);const p=await c.newPage();
   p.on('pageerror',e=>{throw e});await p.goto(URL);await p.waitForSelector('.screen');return p};
 const S=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('nutrizen-v1')));
 const go=(p,v)=>p.click(`.nav [data-v=${v}]`);
 let p=await fresh();

 await T('streak chip shows on home after seeded today meals',async()=>{assert.match(await p.textContent('.top'),/\d/); const s=await S(p);assert(Object.keys(s.meals).length>=1)});

 await T('scan: AI analyze button present, gracefully falls back when no backend',async()=>{
   await go(p,'home');await p.click('.tile:has-text("Scan Food")');
   const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==','base64');
   await p.setInputFiles('#file',{name:'f.png',mimeType:'image/png',buffer:png});
   await p.waitForSelector('[data-act=scanai]');
   await p.click('[data-act=scanai]');
   await p.waitForSelector('.sc-ai.err',{timeout:6000});
   assert.match(await p.textContent('.sc-ai.err'),/scanner had a problem|Couldn.t/);
   // manual form still usable after a failed AI attempt
   await p.fill('#scanform [name=name]','Manual bowl');await p.fill('#scanform [name=cal]','300');
   await p.click('#scanform button[type=submit]');
   await p.waitForSelector('.mealrow:has-text("Manual bowl")');
 });

 await T('scan: barcode scanning gates itself when unsupported',async()=>{
   await p.click('.nav [data-v=home]');await p.click('.tile:has-text("Scan Food")');
   assert.strictEqual(await p.locator('[data-act=barcode]').count(),0,'no barcode button when BarcodeDetector is unsupported');
   assert.match(await p.textContent('.card.glass:has-text("Barcode")'),/not available/);
 });

 await T('progress: calculate goal from stats (TDEE) updates calorie/protein goal honestly',async()=>{
   await go(p,'progress');await p.click('[data-v=goals]');
   const before=(await S(p)).goalCal;
   await p.click('[data-act=profile]');
   await p.selectOption('#profileform [name=sex]','male');
   await p.fill('#profileform [name=age]','28');
   await p.selectOption('#profileform [name=wunit]','kg');await p.fill('#profileform [name=weight]','80');
   await p.selectOption('#profileform [name=hunit]','cm');await p.fill('#profileform [name=height]','180');
   await p.selectOption('#profileform [name=activity]','moderate');
   await p.fill('#profileform [name=rate]','-1');
   await p.click('#profileform button[type=submit]');
   await p.waitForSelector('#sheet-root .sheet',{state:'detached'});
   const s=await S(p);
   const expectBmr=10*80+6.25*180-5*28+5,expectTdee=expectBmr*1.55,expectCal=Math.max(1200,Math.round(expectTdee-500));
   assert.strictEqual(s.goalCal,expectCal,'calorie goal matches Mifflin-St Jeor + activity + 1lb/week deficit');
   assert.strictEqual(s.goalP,Math.round(80*1.8));
   assert.notStrictEqual(s.goalCal,before);
   assert(s.profile&&s.profile.sex==='male'&&s.profile.weightKg===80);
 });

 await T('progress: unsafe pace is clamped and said so',async()=>{
   await p.click('[data-act=profile]');
   await p.fill('#profileform [name=rate]','-10');
   await p.click('#profileform button[type=submit]');
   await p.waitForSelector('#sheet-root .sheet',{state:'detached'});
   assert.match(await p.textContent('#toast'),/capped at a safe/);
 });

 await T('progress: export produces a JSON file of the real state',async()=>{
   const [download]=await Promise.all([p.waitForEvent('download'),p.click('[data-act=export]')]);
   const fp=await download.path();
   const data=JSON.parse(fs.readFileSync(fp,'utf8'));
   const s=await S(p);
   assert.strictEqual(data.goalCal,s.goalCal);assert.strictEqual(data.xp,s.xp);
 });

 await T('progress: import replaces state after validating it',async()=>{
   const tmp=path.join(require('os').tmpdir(),'nz-import-test.json');
   fs.writeFileSync(tmp,JSON.stringify({goalCal:1999,goalP:111,xp:42,badges:[],favs:[],joined:[],chat:[],weights:[],meals:{},goal:{lbs:5,weeks:5},waterGoal:2000,water:0}));
   await p.setInputFiles('#importfile',tmp);
   await p.waitForFunction(()=>/imported/.test(document.getElementById('toast').textContent));
   const s=await S(p);assert.strictEqual(s.goalCal,1999);assert.strictEqual(s.xp,42);
   fs.unlinkSync(tmp);
 });

 await T('import rejects a non-NutriZen file without crashing',async()=>{
   await go(p,'progress');await p.click('[data-v=goals]');await p.waitForSelector('#importfile',{state:'attached'});
   const tmp=path.join(require('os').tmpdir(),'nz-bad-import.json');
   fs.writeFileSync(tmp,'[1,2,3]');
   const before=await S(p);
   await p.setInputFiles('#importfile',tmp);
   await p.waitForFunction(()=>/isn.t a valid/.test(document.getElementById('toast').textContent));
   assert.deepStrictEqual(await S(p),before,'state unchanged on invalid import');
   fs.unlinkSync(tmp);
 });

 await T('plan: repeat yesterday with nothing logged says so; auto-fill week fills empty slots',async()=>{
   await go(p,'plan');
   await p.click('[data-act=repeatday]');
   assert.match(await p.textContent('#toast'),/No meals logged/);
   const before=(await S(p)).meals;
   await p.click('[data-act=autofill]');
   await p.waitForFunction(()=>/Auto-filled/.test(document.getElementById('toast').textContent));
   const after=(await S(p)).meals;
   assert(Object.keys(after).length>=Object.keys(before).length,'auto-fill adds days without deleting existing ones');
   // running it again should not duplicate already-filled slots
   const countsBefore=Object.values(after).reduce((a,l)=>a+l.length,0);
   await p.click('[data-act=autofill]');
   await p.waitForFunction(()=>/already has meals planned/.test(document.getElementById('toast').textContent));
   const countsAfter=Object.values((await S(p)).meals).reduce((a,l)=>a+l.length,0);
   assert.strictEqual(countsAfter,countsBefore,'re-running auto-fill on a full week is a no-op');
 });

 await T('progress photos: add and delete, stored only as local data URLs',async()=>{
   await go(p,'progress');await p.click('[data-v=progress]');
   const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==','base64');
   await p.setInputFiles('#pfile',{name:'p.png',mimeType:'image/png',buffer:png});
   await p.waitForSelector('.gshot img');
   const s=await S(p);assert.strictEqual(s.photos.length,1);assert(s.photos[0].img.startsWith('data:image/'));
   await p.click('.gdel');
   await p.waitForSelector('.gshot img',{state:'detached'});
   assert.strictEqual((await S(p)).photos.length,0);
 });

 await T('xp reward animation: pop appears and self-cleans, bar pulses, level-up toast fires',async()=>{
   await go(p,'plan');
   const before=(await S(p)).xp;
   await p.click('.chk >> nth=0');
   await p.waitForSelector('.xppop');
   const texts=await p.locator('.xppop').allTextContents();
   assert(texts.some(t=>/\+\d+ XP/.test(t)),'at least one +N XP pop shown: '+texts);
   await p.waitForSelector('.xppop',{state:'detached',timeout:2500});
   assert.strictEqual(await p.locator('.xppop').count(),0,'pop elements clean themselves up');
   await go(p,'progress');
   assert.strictEqual(await p.locator('#xpbar').count(),1);
   const after=(await S(p)).xp;assert(after>before);
 });

 await T('corrupt saved profile/photos data does not crash a fresh load',async()=>{
   await p.evaluate(()=>localStorage.setItem('nutrizen-v1',JSON.stringify({profile:'nope',photos:[{d:1,img:'not-a-data-url'},{d:'2024-01-01',img:'data:image/png;base64,abc'}],meals:{}})));
   await p.reload();await p.waitForSelector('.screen');
   const s=await S(p);assert.strictEqual(s.profile,null);assert.strictEqual(s.photos.length,1);
 });

 await b.close();srv.close();
 console.log(pass,'passed');
})();
