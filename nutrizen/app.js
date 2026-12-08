(()=>{
const R=window.RECIPES,$=(s,r=document)=>r.querySelector(s);
const ic=(n,c='')=>`<svg class="ic ${c}"><use href="#${n}"/></svg>`;
const esc=s=>String(s).replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const iso=d=>{const x=new Date(d);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')};
let today=iso(new Date());
const uid=()=>(crypto.randomUUID?crypto.randomUUID():'id'+Date.now().toString(36)+Math.random().toString(36).slice(2,10));
const SLOTS=['Breakfast','Lunch','Dinner','Snack'];
const TIMES={Breakfast:'8:00 AM',Lunch:'12:30 PM',Dinner:'7:00 PM',Snack:'3:30 PM'};

/* ---------- state ---------- */
const KEY='nutrizen-v1';
function seed(){
  const w=[];const base=new Date();
  [[56,150],[49,149.2],[42,148.4],[35,147.6],[28,147.1],[21,146.4],[14,146.2],[7,145.9],[0,145.8]].forEach(([d,v])=>{const x=new Date(base);x.setDate(x.getDate()-d);w.push({d:iso(x),w:v})});
  const mk=(slot,r,done)=>({id:uid(),slot,name:r.name,cal:r.cal,p:r.p,c:r.c,f:r.f,done,rid:r.id});
  return{goalCal:1600,goalP:120,goalC:200,goalF:55,water:0,waterGoal:2500,meals:{[today]:[mk('Breakfast',R[0],true),mk('Lunch',R[1],true),mk('Dinner',R[2],false)]},
    favs:[],joined:[],chat:[],weights:w,goal:{lbs:10,weeks:12},xp:0,badges:[],tipI:0,waterDay:today,profile:null,photos:[]};
}
function sanitize(p){
  const d=seed();if(!p||typeof p!=='object'||Array.isArray(p))return d;
  const n=(v,f)=>typeof v==='number'&&isFinite(v)&&v>0?v:f,a=v=>Array.isArray(v)?v:[];
  const o={...d,...p};o.goalCal=n(p.goalCal,d.goalCal);o.goalP=n(p.goalP,d.goalP);o.goalC=n(p.goalC,d.goalC);o.goalF=n(p.goalF,d.goalF);o.waterGoal=n(p.waterGoal,d.waterGoal);
  o.water=Math.max(0,+p.water||0);o.xp=Math.max(0,+p.xp||0);o.favs=a(p.favs);o.joined=a(p.joined);o.badges=a(p.badges);o.chat=a(p.chat).filter(m=>m&&(m.r==='u'||m.r==='a')&&typeof m.t==='string').slice(-40);
  o.weights=a(p.weights).filter(x=>x&&typeof x.d==='string'&&isFinite(x.w)).map(x=>({d:x.d,w:+x.w}));
  o.goal=p.goal&&n(p.goal.lbs,0)&&n(p.goal.weeks,0)?{lbs:+p.goal.lbs,weeks:+p.goal.weeks}:d.goal;
  o.photos=a(p.photos).filter(x=>x&&typeof x.d==='string'&&typeof x.img==='string'&&x.img.startsWith('data:image/')).map(x=>({id:String(x.id||uid()),d:x.d,img:x.img}));
  o.profile=p.profile&&typeof p.profile==='object'&&!Array.isArray(p.profile)&&n(p.profile.age,0)&&n(p.profile.heightCm,0)&&n(p.profile.weightKg,0)?{
    sex:['male','female','other'].includes(p.profile.sex)?p.profile.sex:'other',
    age:+p.profile.age,heightCm:+p.profile.heightCm,weightKg:+p.profile.weightKg,
    activity:(window.NZCalc?.ACTIVITY||[]).some(x=>x[0]===p.profile.activity)?p.profile.activity:'moderate',
    rateLb:typeof p.profile.rateLb==='number'&&isFinite(p.profile.rateLb)?Math.max(-2,Math.min(2,p.profile.rateLb)):0,
    units:p.profile.units==='us'?'us':'metric'
  }:null;
  o.meals=p.meals&&typeof p.meals==='object'&&!Array.isArray(p.meals)?p.meals:{};
  for(const k of Object.keys(o.meals)){o.meals[k]=a(o.meals[k]).filter(m=>m&&typeof m.name==='string'&&isFinite(m.cal)).map(m=>({id:String(m.id||uid()),slot:SLOTS.includes(m.slot)?m.slot:'Snack',name:m.name,cal:+m.cal,p:+m.p||0,c:+m.c||0,f:+m.f||0,done:!!m.done,rid:m.rid,img:typeof m.img==='string'&&m.img.startsWith('data:image/')?m.img:undefined,xpd:!!m.xpd}));if(!o.meals[k].length)delete o.meals[k]}
  if(o.waterDay!==today){o.water=0;o.waterDay=today}return o}
function load(){let p=null;try{p=JSON.parse(localStorage.getItem(KEY))}catch(e){}return sanitize(p)}
let S=load(),warned=false;
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){if(!warned){warned=true;toast('Storage is full or blocked — changes may not be kept')}}};
function rollDay(){const n=iso(new Date());if(n!==today){if(sel===today)sel=n;today=n;S.water=0;S.waterDay=n;save()}}
let epoch=0,pending=false,remoteOff=location.protocol==='file:',tab='home',sub='progress',sel=today,rf='All',q='',range='1M',scanImg=null;
let scanAI=null,barcodeStream=null,barcodeRAF=null;

/* ---------- helpers ---------- */
const artCache=new Map();
function art(r,id){ // illustrated top-down bowl, deterministic per recipe; cached because it is rebuilt on every render
  const key=id||r.id;if(artCache.has(key))return artCache.get(key);
  let seedn=[...key].reduce((a,c)=>a*31+c.charCodeAt(0),7);const rnd=()=>((seedn=(seedn*1103515245+12345)&0x7fffffff)/0x7fffffff);
  const [base,...cols]=r.pal;let b='';
  for(let i=0;i<30;i++){const a=rnd()*6.283,d=Math.sqrt(rnd())*34,x=(50+Math.cos(a)*d).toFixed(1),y=(50+Math.sin(a)*d).toFixed(1),col=cols[Math.floor(rnd()*cols.length)];
    b+=i%3?`<ellipse cx="${x}" cy="${y}" rx="${(3+rnd()*5).toFixed(1)}" ry="${(2+rnd()*4).toFixed(1)}" transform="rotate(${(rnd()*180)|0} ${x} ${y})" fill="${col}"/>`:`<circle cx="${x}" cy="${y}" r="${(2+rnd()*4).toFixed(1)}" fill="${col}"/>`;}
  const out=`<svg class="art" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><rect width="100" height="100" fill="url(#nz-bg)"/><circle cx="50" cy="52" r="46" fill="#000" opacity=".35"/><circle cx="50" cy="50" r="45" fill="url(#nz-plate)"/><circle cx="50" cy="50" r="38" fill="${base}"/>${b}<circle cx="50" cy="50" r="38" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="1"/></svg>`;
  artCache.set(key,out);return out}
const thumb=m=>{const r=R.find(x=>x.id===m.rid);return `<div class="thumb">${m.img?`<img src="${m.img}" alt="" style="width:100%;height:100%;object-fit:cover">`:r?art(r,r.id+'t'):`<svg viewBox="0 0 10 10"><rect width="10" height="10" fill="#26382c"/><use href="#leaf" x="2" y="2" width="6" height="6" fill="#e8bb69"/></svg>`}</div>`};
function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('show');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('show'),2200)}
/* ---------- XP reward animation: a floating "+N XP" pop, a bar-fill pulse, a level-up beat ---------- */
function xpPop(amount,el){
  if(!amount)return;
  const host=$('#phone');if(!host)return;
  const hr=host.getBoundingClientRect();
  let x=hr.width/2,y=28;
  if(el&&el.getBoundingClientRect){const r=el.getBoundingClientRect();x=r.left+r.width/2-hr.left;y=r.top-hr.top}
  const s=document.createElement('span');
  s.className='xppop';s.style.left=x+'px';s.style.top=y+'px';s.textContent='+'+amount+' XP';s.setAttribute('aria-hidden','true');
  host.appendChild(s);
  const done=()=>s.remove();s.addEventListener('animationend',done);setTimeout(done,1500);
}
function afterXpRender(beforeLv){
  const bar=$('#xpbar');if(bar){bar.classList.remove('xp-pulse');void bar.offsetWidth;bar.classList.add('xp-pulse')}
  const afterLv=Math.floor(S.xp/100);
  if(afterLv>beforeLv){
    const lv=$('#lvtext');if(lv){lv.classList.remove('lvup');void lv.offsetWidth;lv.classList.add('lvup')}
    setTimeout(()=>toast('Level up! You\'re now level '+(afterLv+1)),650);
  }
}
const dayMeals=d=>S.meals[d]||[];
const dayList=d=>S.meals[d]||(S.meals[d]=[]);
function tot(d,onlyDone=true){return dayMeals(d).filter(m=>!onlyDone||m.done).reduce((a,m)=>({cal:a.cal+m.cal,p:a.p+m.p,c:a.c+m.c,f:a.f+m.f}),{cal:0,p:0,c:0,f:0})}
function award(){
  const has=id=>S.badges.includes(id),give=(id)=>{if(!has(id)){S.badges.push(id);S.xp+=25;const b=BADGES.find(x=>x.id===id);setTimeout(()=>{xpPop(25);toast('Reward unlocked: '+b.name+' +25 XP')},350)}};
  const all=Object.values(S.meals).flat(),t=tot(today),dm=dayMeals(today);
  if(all.some(m=>m.done))give('first');
  if(S.water>=S.waterGoal)give('hydra');
  if(t.p>=S.goalP)give('protein');
  if(dm.length>=3&&dm.every(m=>m.done))give('clean');
  if(S.goalSet)give('goal');
  if(S.joined.length)give('team');
  if(S.favs.length>=3)give('chef');
  save();
}
const pct=(a,b)=>Math.max(0,Math.min(100,Math.round(a/b*100)));
function ring(p){const r=44,c=2*Math.PI*r;return `<div class="ring"><svg viewBox="0 0 104 104" width="104" height="104"><defs><linearGradient id="rg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8dff9c"/><stop offset="1" stop-color="#2fae6b"/></linearGradient></defs><circle cx="52" cy="52" r="${r}" fill="none" stroke="rgba(255,255,255,.12)" stroke-width="9"/><circle cx="52" cy="52" r="${r}" fill="none" stroke="url(#rg)" stroke-width="9" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c*(1-p/100)}" style="transition:stroke-dashoffset .8s"/></svg><div class="c"><b>${p}%</b><span>Daily Goal</span></div></div>`}
const greet=()=>{const h=new Date().getHours();return h<12?'Good morning':h<18?'Good afternoon':'Good evening'};

/* ---------- views ---------- */
const V={};
V.home=()=>{
  const t=tot(today),p=pct(t.cal,S.goalCal),tip=TIPS[S.tipI%TIPS.length],streakN=NZCalc.streak(S.meals,today);
  const feat=R.find(r=>r.id==='r4');
  return `<div class="screen">
  <div class="top"><div class="brand">${`<svg class="ic" style="fill:currentColor;stroke:none;width:26px;height:26px;color:var(--gold)"><use href="#leaf"/></svg>`}NutriZen</div><span style="flex:1"></span>
   ${streakN?`<span class="xp glass" title="Consecutive days with a logged meal">${ic('i-flame').replace('class="ic ','class="ic " style="width:16px;height:16px;color:#ff8a3d" data-x="')} ${streakN}</span>`:''}
   <button class="icon-btn" data-act="goto" data-v="recipes" data-focus="1" aria-label="Search recipes">${ic('i-search')}</button>
   <button class="icon-btn" data-act="bell" aria-label="Rewards and tips">${ic('i-bell')}</button></div>
  <div class="card glass hero-card mt"><div><div class="greet">${greet()}!<br>Welcome back.</div><div class="mut">${p>=100?'You hit your goal today. Nice work!':p>=50?'You\'re on track today.':'Log a meal to get started.'}</div></div>${ring(p)}</div>
  <div class="card glass mt"><div class="cal">${ic('i-flame')}<div style="flex:1"><div class="mut small">Calories</div><div><b>${t.cal.toLocaleString()}</b> <span class="mut">/ ${S.goalCal.toLocaleString()}</span></div></div></div><div class="bar mt" style="margin-top:10px"><i style="width:${p}%"></i></div></div>
  <div class="macros mt">
    <div class="macro glass">${ic('i-dumb','')}<b>${t.p}g</b><span>Protein</span></div>
    <div class="macro glass">${ic('i-wheat')}<b>${t.c}g</b><span>Carbs</span></div>
    <div class="macro glass">${ic('i-drop','')}<b>${t.f}g</b><span>Fats</span></div>
    <button class="macro glass" data-act="water" aria-label="Add a glass of water">${ic('i-drop')}<b>${(S.water/1000).toFixed(2).replace(/\.?0+$/,'')}/${S.waterGoal/1000}L</b><span>Water +</span></button></div>
  <div class="plan-banner mt2"><div style="position:relative;z-index:1;max-width:58%"><h3>Today's pick</h3><div class="mut small">${feat.name} · ${feat.cal} cal · ${feat.p}g protein</div><button class="btn gold" data-act="recipe" data-id="${feat.id}">View recipe →</button></div><div class="art" style="border-radius:50%;overflow:hidden">${art(feat,'hero')}</div></div>
  <div class="row sp mt2"><h2>Quick Actions</h2></div>
  <div class="qa mt" style="margin-top:12px">
   <button class="tile glass" data-act="goto" data-v="scan">${ic('i-scan')}Scan Food</button>
   <button class="tile glass" data-act="addmeal">${ic('i-plus')}Add Meal</button>
   <button class="tile glass" data-act="goto" data-v="recipes">${ic('i-chef')}View Recipes</button>
   <button class="tile glass" data-act="weigh">${ic('i-chart')}Track Weight</button></div>
  <button class="card glass mt2 tip ask" data-act="goto" data-v="assistant" style="width:100%;text-align:left">${ic('i-chat')}<div><b>Ask NutriZen</b><div class="mut" style="margin-top:3px">Meal ideas, swaps, “what can I cook with…”, nutrition basics.</div></div></button>
  <div class="card glass mt tip">${ic('i-bulb')}<div><b>${tip[0]}</b><div class="mut" style="margin-top:3px">${tip[1]}</div><button class="link" data-act="tip" style="margin-top:8px;color:var(--gold)">Another tip</button></div></div>
  </div>`};

function weekDays(){const d=new Date(sel+'T12:00');const mon=new Date(d);mon.setDate(d.getDate()-((d.getDay()+6)%7));return [...Array(7)].map((_,i)=>{const x=new Date(mon);x.setDate(mon.getDate()+i);return x})}
V.plan=()=>{
  const ms=dayMeals(sel),t=tot(sel,false),tp=t.p*4+t.c*4+t.f*9||1;
  const seg=(v,c)=>pct(v,tp)/100*251,a=seg(t.p*4),b=seg(t.c*4),c=seg(t.f*9);
  const dn=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
  return `<div class="screen"><div class="top"><button class="icon-btn" data-act="goto" data-v="home" aria-label="Back">${ic('i-back')}</button><h2 style="flex:1;text-align:center">Meal Planner</h2><button class="icon-btn" data-act="today" aria-label="Jump to today">${ic('i-cal')}</button></div>
  <div class="week">${weekDays().map((d,i)=>`<button class="day ${iso(d)===sel?'on':''}" data-act="day" data-d="${iso(d)}" aria-label="${d.toDateString()}">${dn[i]}<b>${d.getDate()}</b></button>`).join('')}</div>
  ${SLOTS.map(s=>{const l=ms.filter(m=>m.slot===s);return `<div class="slot"><span>${s}</span><span class="mut small" style="align-self:center">${TIMES[s]}</span></div>
   ${l.map(m=>`<div class="mealrow glass"><button class="row" style="flex:1;min-width:0;text-align:left" data-act="${m.rid?'recipe':'noop'}" data-id="${m.rid||''}">${thumb(m)}<div class="t"><b>${esc(m.name)}</b><span class="mut small">${m.cal} cal • ${m.p}g protein</span></div></button>
    <button class="del" data-act="rm" data-id="${m.id}" aria-label="Remove ${esc(m.name)}">${ic('i-x')}</button>
    <button class="chk ${m.done?'on':''}" data-act="done" data-id="${m.id}" role="checkbox" aria-checked="${m.done}" aria-label="Mark ${esc(m.name)} eaten">${ic('i-check')}</button></div>`).join('')||`<div class="mut small" style="padding:4px 4px 0">Nothing planned yet.</div>`}`}).join('')}
  <button class="add-meal mt" data-act="addmeal">${ic('i-plus')} Add Meal</button>
  <div class="row mt" style="gap:10px"><button class="btn ghost" style="flex:1" data-act="repeatday">${ic('i-repeat')} Repeat yesterday</button><button class="btn ghost" style="flex:1" data-act="autofill">${ic('i-sparkle')} Auto-fill week</button></div>
  <div class="card glass mt2"><h3>Nutrition Breakdown</h3><div class="donut mt" style="margin-top:12px"><svg viewBox="0 0 100 100" width="110" height="110" style="transform:rotate(-90deg)"><circle cx="50" cy="50" r="40" fill="none" stroke="rgba(255,255,255,.1)" stroke-width="14"/>
   ${t.cal?`<circle cx="50" cy="50" r="40" fill="none" stroke="var(--prot)" stroke-width="14" stroke-dasharray="${a} 251"/><circle cx="50" cy="50" r="40" fill="none" stroke="var(--carb)" stroke-width="14" stroke-dasharray="${b} 251" stroke-dashoffset="${-a}"/><circle cx="50" cy="50" r="40" fill="none" stroke="var(--fat)" stroke-width="14" stroke-dasharray="${c} 251" stroke-dashoffset="${-(a+b)}"/>`:''}</svg>
   <div class="legend"><div><i style="background:var(--prot)"></i>Protein<b>${t.cal?pct(t.p*4,tp):0}%</b></div><div><i style="background:var(--carb)"></i>Carbs<b>${t.cal?pct(t.c*4,tp):0}%</b></div><div><i style="background:var(--fat)"></i>Fats<b>${t.cal?pct(t.f*9,tp):0}%</b></div></div></div>
   <div class="mut small" style="margin-top:10px">Planned total: ${t.cal} cal for ${sel===today?'today':sel}</div></div></div>`};

V.recipes=()=>{
  const f=R.filter(r=>(rf==='All'||(rf==='Favorites'?S.favs.includes(r.id):r.tags.includes(rf)))&&(!q||(r.name+r.tags.join(' ')+r.ing.join(' ')).toLowerCase().includes(q.toLowerCase())));
  return `<div class="screen"><div class="top"><button class="icon-btn" data-act="goto" data-v="home" aria-label="Back">${ic('i-back')}</button><h2 style="flex:1;text-align:center">Recipes</h2><span style="width:40px"></span></div>
  <label class="search glass">${ic('i-search')}<input id="q" type="search" placeholder="Search recipes or ingredients…" value="${esc(q)}" aria-label="Search recipes"></label>
  <div class="chips">${['All','High Protein','Low Carb','Quick','Vegetarian','Favorites'].map(c=>`<button class="chip ${rf===c?'on':''}" data-act="rf" data-v="${c}">${c}</button>`).join('')}</div>
  <div id="rlist">${rlist(f)}</div></div>`};
function rlist(f){return f.length?f.map(r=>`<div style="position:relative"><button class="fav ${S.favs.includes(r.id)?'on':''}" data-act="fav" data-id="${r.id}" aria-label="Favourite ${r.name}" aria-pressed="${S.favs.includes(r.id)}">${ic('i-heart')}</button>
   <button class="rcard" data-act="recipe" data-id="${r.id}">${art(r)}<div class="shade"></div>${r.top?'<span class="badge">★ Top Pick</span>':''}<div class="meta"><h3>${r.name}</h3><div class="row sp small"><span><span class="star">★</span> ${r.rating} (${r.reviews} reviews)</span><span>${ic('i-clock').replace('class="ic ','class="ic " style="width:15px;height:15px;vertical-align:-3px" data-x="')} ${r.min} min</span></div></div></button></div>`).join(''):`<div class="empty">${rf==='Favorites'?'Tap the heart on a recipe to save it here.':'No recipes match. Try a different search.'}</div>`}

function chart(){
  const days={'1W':7,'1M':31,'3M':92,'1Y':366}[range],cut=new Date();cut.setDate(cut.getDate()-days);
  const pts=S.weights.filter(x=>new Date(x.d+'T12:00')>=cut).sort((a,b)=>a.d<b.d?-1:1);
  if(pts.length<2)return `<div class="empty">Add at least two weigh-ins in this range to see a chart.</div>`;
  const ws=pts.map(p=>p.w),mn=Math.min(...ws)-1,mx=Math.max(...ws)+1,W=300,H=130;
  const t0=new Date(pts[0].d).getTime(),t1=new Date(pts.at(-1).d).getTime()||1;
  const X=p=>8+(new Date(p.d).getTime()-t0)/Math.max(1,t1-t0)*(W-16),Y=p=>10+(1-(p.w-mn)/(mx-mn))*(H-24);
  const line=pts.map((p,i)=>(i?'L':'M')+X(p).toFixed(1)+' '+Y(p).toFixed(1)).join(' '),last=pts.at(-1);
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Weight from ${pts[0].w} to ${last.w} pounds"><defs><linearGradient id="cf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5fd68a" stop-opacity=".35"/><stop offset="1" stop-color="#5fd68a" stop-opacity="0"/></linearGradient></defs>
  ${[0,1,2,3].map(i=>`<line x1="0" x2="${W}" y1="${10+i*34}" y2="${10+i*34}" stroke="rgba(255,255,255,.08)"/>`).join('')}
  <path d="${line} L${X(last)} ${H} L${X(pts[0])} ${H}Z" fill="url(#cf)"/><path d="${line}" fill="none" stroke="#5fd68a" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
  <circle cx="${X(last)}" cy="${Y(last)}" r="4.5" fill="#5fd68a"/><text x="${Math.min(X(last),W-6)}" text-anchor="end" y="${Math.max(12,Y(last)-10)}" fill="#f7f2e8" font-size="11" font-weight="600">${last.w} lbs</text></svg>`}

V.progress=()=>{
  const lv=Math.floor(S.xp/100)+1,s=sub;
  const seg=`<div class="seg" role="tablist">${[['progress','Progress'],['goals','Goals'],['community','Community']].map(([k,l])=>`<button class="${s===k?'on':''}" role="tab" aria-selected="${s===k}" data-act="sub" data-v="${k}">${l}</button>`).join('')}</div>`;
  let body='';
  if(s==='progress'){
    const first=S.weights[0]?.w,cur=S.weights.at(-1)?.w;
    body=`<div class="seg" style="margin-top:0">${['1W','1M','3M','1Y'].map(r=>`<button class="${range===r?'on':''}" data-act="range" data-v="${r}">${r}</button>`).join('')}</div>
    <div class="card glass">${chart()}<div class="row sp mt small" style="margin-top:10px"><span class="mut">Start ${first??'–'} lbs</span><span><b>${cur??'–'} lbs</b> now</span></div></div>
    <button class="btn gold full mt" data-act="weigh">${ic('i-plus')} Log weight</button>
    <div class="row sp mt2"><h2>Rewards</h2><span class="xp glass" id="lvtext">${ic('i-star').replace('class="ic ','class="ic " style="width:16px;height:16px" data-x="')} Level ${lv} · ${S.xp} XP</span></div>
    <div class="bar mt" id="xpbar" style="margin-top:10px"><i style="width:${S.xp%100}%"></i></div>
    <div class="badges mt">${BADGES.map(b=>`<div class="bdg glass ${S.badges.includes(b.id)?'on':''}" title="${b.desc}">${ic(b.icon)}<b>${b.name}</b><span class="mut" style="font-size:10.5px">${b.desc}</span></div>`).join('')}</div>
    <div class="row sp mt2"><h2>Progress Photos</h2><button class="icon-btn" data-act="addphoto" aria-label="Add progress photo">${ic('i-camera')}</button></div>
    <input id="pfile" type="file" accept="image/*" capture="environment" hidden>
    ${S.photos.length?`<div class="gallery mt">${S.photos.slice().sort((a,b)=>a.d<b.d?1:-1).map(ph=>`<div class="gshot"><img src="${ph.img}" alt="Progress photo from ${ph.d}"><span>${ph.d.slice(5)}</span><button class="del gdel" data-act="delphoto" data-id="${ph.id}" aria-label="Delete photo from ${ph.d}">${ic('i-x')}</button></div>`).join('')}</div>`
     :`<p class="mut small mt">No progress photos yet. Like your weight log, they're stored only on this device.</p>`}`;
  }else if(s==='goals'){
    const first=S.weights[0]?.w||0,cur=S.weights.at(-1)?.w||0,lost=Math.max(0,+(first-cur).toFixed(1)),p=pct(lost,S.goal.lbs);
    body=`<div class="card glass" style="text-align:center"><div style="color:var(--ok)">${ic('i-target').replace('class="ic ','class="ic " style="width:44px;height:44px" data-x="')}</div><h2 class="mt" style="margin-top:10px">Lose ${S.goal.lbs} lbs</h2><div class="mut">in ${S.goal.weeks} weeks</div>
    <div class="bar mt"><i style="width:${p}%;background:linear-gradient(90deg,#2fae6b,#8dff9c)"></i></div><div class="row sp small mt" style="margin-top:8px"><span><b>${lost} lbs</b> lost</span><span class="mut">${p}% there</span></div></div>
    <button class="card glass mt2 tip ask" data-act="profile" style="width:100%;text-align:left">${ic('i-sparkle')}<div><b>Calculate my goal from my stats</b><div class="mut" style="margin-top:3px">Age, height, weight & activity → an estimated calorie and protein target (Mifflin-St Jeor formula).</div></div></button>
    <form id="goalform" class="card glass mt"><h3>Update goal</h3>
     <label class="field">Pounds to lose<input name="lbs" type="number" min="1" max="100" step="0.5" value="${S.goal.lbs}" required></label>
     <label class="field">Weeks<input name="weeks" type="number" min="1" max="104" value="${S.goal.weeks}" required></label>
     <label class="field">Daily calorie goal<input name="cal" type="number" min="1000" max="5000" step="50" value="${S.goalCal}" required></label>
     <label class="field">Daily protein goal (g)<input name="p" type="number" min="20" max="400" value="${S.goalP}" required></label>
     <button class="btn gold full mt" type="submit">Save goal</button><p class="mut small mt" style="margin-top:10px">Steady progress is about 0.5–2 lb a week. For a goal that needs a very low calorie intake, or if you have a medical condition, talk with a doctor or dietitian first.</p></form>
    <div class="row mt" style="gap:10px"><button class="btn ghost" style="flex:1" data-act="export">${ic('i-download')} Export data</button><button class="btn ghost" style="flex:1" data-act="importbtn">${ic('i-upload')} Import data</button></div>
    <input id="importfile" type="file" accept="application/json" hidden>
    <p class="mut small mt">Your data never leaves this device unless you export it yourself — no account needed.</p>
    <button class="btn ghost full mt" data-act="reset">Reset demo data</button>`;
  }else{
    body=`<h3>Challenges</h3>`+CHALLENGES.map(c=>`<div class="card glass mt" style="margin-top:12px"><div class="row sp"><div style="flex:1"><b>${c.name}</b><div class="mut small" style="margin-top:3px">${c.desc}</div><div class="mut small" style="margin-top:6px">${c.joined} joined</div></div>
      <button class="btn ${S.joined.includes(c.id)?'ghost':'gold'}" data-act="join" data-id="${c.id}" style="padding:10px 16px;min-height:40px">${S.joined.includes(c.id)?'Joined ✓':'Join'}</button></div></div>`).join('')+
     `<p class="mut small mt">Challenges are tracked on this device. A shared community feed isn't available yet.</p>`;
  }
  return `<div class="screen"><div class="top"><button class="icon-btn" data-act="goto" data-v="home" aria-label="Back">${ic('i-back')}</button><h2 style="flex:1;text-align:center">${s==='goals'?'Your Goals':s==='community'?'Community':'Progress'}</h2><span style="width:40px"></span></div>${seg}${body}</div>`};

const CHIPS=['High protein dinner','Quick vegetarian lunch','I have eggs and spinach','Substitute for butter','What is fibre?','How am I doing today?'];
const msgHtml=m=>`<div class="msg ${m.r}"><div class="bub">${esc(m.t).replace(/\n/g,'<br>')}${(m.ids||[]).map(id=>{const r=R.find(x=>x.id===id);return r?`<button class="rchip" data-act="recipe" data-id="${r.id}">${esc(r.name)} <span class="mut">· ${r.cal} cal</span></button>`:''}).join('')}${m.mode?`<div class="mode">${m.mode==='online'?'Online assistant':'Built-in assistant'}</div>`:''}</div></div>`;
V.assistant=()=>`<div class="screen chatscreen"><div class="top"><button class="icon-btn" data-act="goto" data-v="home" aria-label="Back">${ic('i-back')}</button><h2 style="flex:1;text-align:center">NutriZen Assistant</h2><button class="icon-btn" data-act="clearchat" aria-label="Clear chat">${ic('i-x')}</button></div>
  <div id="msgs" class="msgs" aria-live="polite">${S.chat.length?S.chat.map(msgHtml).join(''):`<div class="msg a"><div class="bub">Hi! I can suggest meals, work out what to cook from what you have, explain nutrition basics, suggest swaps, add meals to your plan or log water.<div class="mode">General info only — not medical advice. Always check labels for allergens.</div></div></div>`}${pending?'<div class="msg a"><div class="bub typing" aria-label="Assistant is typing"><i></i><i></i><i></i></div></div>':''}</div>
  <div class="chips sug">${CHIPS.map(c=>`<button class="chip" data-act="ask" data-q="${esc(c)}">${esc(c)}</button>`).join('')}</div>
  <form id="chatform" class="chatbar glass"><input id="chatin" maxlength="400" placeholder="Ask about food…" autocomplete="off" aria-label="Message"><button class="send" aria-label="Send" ${pending?'disabled':''}>${ic('i-send')}</button></form></div>`;
const aiBlock=()=>scanAI?.pending?`<div class="card glass mt sc-ai"><span class="spin"></span><div>Analysing your photo…</div></div>`
 :scanAI?.err?`<div class="card glass mt sc-ai err">${ic('i-x')}<div><b>Couldn't analyze that photo</b><div class="mut small" style="margin-top:3px">${esc(scanAI.err)} Fill in the details below instead.</div></div></div>`
 :scanAI?.data?`<div class="card glass mt sc-ai ok">${ic('i-sparkle')}<div><b>${esc(scanAI.data.name)}</b><div class="mut small" style="margin-top:3px">${scanAI.data.cal} cal · ${scanAI.data.p}g protein · ${scanAI.data.c}g carbs · ${scanAI.data.f}g fat</div>${scanAI.data.notes?`<div class="mut small" style="margin-top:3px">${esc(scanAI.data.notes)}</div>`:''}<div class="mut small" style="margin-top:3px">AI estimate (${Math.round(scanAI.data.confidence*100)}% confidence) — check against the actual portion before logging.</div></div></div>`
 :!remoteOff?`<button class="btn gold full mt" data-act="scanai">${ic('i-sparkle')} Analyze with AI</button>`:'';
V.scan=()=>`<div class="screen"><div class="top"><button class="icon-btn" data-act="goto" data-v="home" aria-label="Back">${ic('i-back')}</button><h2 style="flex:1;text-align:center">Scan Food</h2><span style="width:40px"></span></div>
  ${scanImg?`<div class="scanframe mt"><img class="preview" src="${scanImg}" alt="Your food photo"></div>
  ${aiBlock()}
  <form id="scanform" class="card glass mt"><b>Log this meal</b><p class="mut small" style="margin-top:4px">${scanAI?.data?'Check the AI estimate above against the real portion, then adjust anything below before logging.':'Add the details yourself — your photo is saved with the meal.'}</p>
   <label class="field">Name<input name="name" required maxlength="60" placeholder="e.g. Berry bowl" value="${scanAI?.data?esc(scanAI.data.name):''}"></label>
   <label class="field">Meal<select name="slot">${SLOTS.map(s=>`<option>${s}</option>`).join('')}</select></label>
   <div class="row"><label class="field" style="flex:1">Calories<input name="cal" type="number" min="0" max="3000" required value="${scanAI?.data?scanAI.data.cal:''}"></label><label class="field" style="flex:1">Protein (g)<input name="p" type="number" min="0" max="300" value="${scanAI?.data?scanAI.data.p:0}"></label></div><div class="row"><label class="field" style="flex:1">Carbs (g)<input name="c" type="number" min="0" max="500" value="${scanAI?.data?scanAI.data.c:0}"></label><label class="field" style="flex:1">Fat (g)<input name="f" type="number" min="0" max="300" value="${scanAI?.data?scanAI.data.f:0}"></label></div>
   <button class="btn gold full mt" type="submit">Add to today</button><button type="button" class="btn ghost full mt" style="margin-top:8px" data-act="rescan">Choose another photo</button></form>`
  :`<label class="drop glass mt"><span style="color:var(--gold)">${ic('i-upload').replace('class="ic ','class="ic " style="width:40px;height:40px" data-x="')}</span><b>Take or upload a food photo</b><span class="mut small">${remoteOff?'Snap your meal to save it to your log':'AI can estimate calories & macros from the photo'}</span><input id="file" type="file" accept="image/*" capture="environment" hidden></label>
   <div class="card glass mt"><b>Barcode scanning</b><p class="mut small" style="margin-top:4px">${'BarcodeDetector' in window?'Scan a packaged food’s barcode to pull its nutrition from Open Food Facts.':'Needs a browser with native barcode support (Chrome or Edge on Android/desktop) — not available in this browser.'}</p><div class="row mt" style="margin-top:12px">${'BarcodeDetector' in window?`<button class="btn gold" data-act="barcode">${ic('i-barcode')} Scan barcode</button>`:''}<button class="btn ghost" data-act="addmeal">Add manually</button></div></div>`}</div>`;

/* ---------- render + nav ---------- */
const NAVS=[['home','i-home','Home'],['plan','i-cal','Plans'],['assistant','','Ask NutriZen'],['recipes','i-chef','Recipes'],['progress','i-chart','Progress']];
function buildNav(){$('#nav').innerHTML=NAVS.map(([k,i,l])=>k==='assistant'?`<button class="mid" data-act="goto" data-v="assistant" aria-label="Ask NutriZen assistant"><svg style="fill:currentColor"><use href="#leaf"/></svg></button>`:`<button class="it" data-act="goto" data-v="${k}" aria-label="${l}">${ic(i)}${l}</button>`).join('');syncNav()}
function syncNav(){document.querySelectorAll('#nav [data-v]').forEach(b=>{const on=b.dataset.v===tab;b.classList.toggle('on',on);on?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current')})}
function focusSel(e){if(!e||e===document.body||!e.dataset)return null;if(e.id)return'#'+e.id;if(!e.dataset.act)return null;return'[data-act="'+e.dataset.act+'"]'+['id','v','d','q'].filter(k=>e.dataset[k]!=null).map(k=>`[data-${k}="${String(e.dataset[k]).replace(/["\\]/g,'')}"]`).join('')}
function render(keep){rollDay();const v=$('#view'),y=v.scrollTop,ae=document.activeElement,fs=(v.contains(ae)||$('#nav').contains(ae))?focusSel(ae):null;
  v.classList.toggle('chat',tab==='assistant');v.innerHTML=V[tab]();
  if(keep&&v.firstElementChild)v.firstElementChild.style.animation='none'; // only animate on navigation, not on every tap
  v.scrollTop=keep?y:0;if(tab==='assistant'){const m=$('#msgs');m.scrollHeight&&(m.scrollTop=m.scrollHeight)}
  if(fs){const n=$(fs);if(n&&n!==document.activeElement){n.focus({preventScroll:true});if(n.setSelectionRange&&n.value!=null)try{n.setSelectionRange(n.value.length,n.value.length)}catch(e){}}}}
const go=t=>{tab=t;syncNav();render()};
/* ---------- assistant ---------- */
function ctxNow(){const t=tot(today),dm=dayMeals(today),next=SLOTS.find(s=>!dm.some(m=>m.slot===s&&m.done))||'Snack';
  return{R,dayLabel:'today',summary:{cal:t.cal,goalCal:S.goalCal,p:t.p,goalP:S.goalP,c:t.c,f:t.f,water:S.water,waterGoal:S.waterGoal,left:S.goalCal-t.cal,nextSlot:next}}}
async function askRemote(){const msgs=S.chat.slice(-8).map(m=>({role:m.r==='u'?'user':'assistant',content:m.t.slice(0,1500)}));
  while(msgs.length&&msgs[0].role!=='user')msgs.shift();if(!msgs.length||msgs.at(-1).role!=='user')return null;
  const ac=new AbortController(),to=setTimeout(()=>ac.abort(),15000);
  try{const r=await fetch('api/chat',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({messages:msgs}),signal:ac.signal});
    if(!r.ok){if([404,405,501,503].includes(r.status))remoteOff=true;return null}
    const j=await r.json();const t=j?.choices?.[0]?.message?.content;return typeof t==='string'&&t.trim()?t.trim().slice(0,2000):null}
  catch(e){return null}finally{clearTimeout(to)}}
async function send(text){text=text.trim().slice(0,400);if(!text||pending)return;
  const ep=epoch;S.chat.push({r:'u',t:text});S.chat=S.chat.slice(-40);pending=true;save();if(tab==='assistant')render();
  let out;try{const local=NZAssistant.replyFor(text,ctxNow());out={t:local.text,ids:local.ids,mode:'local'};
    if(local.act?.type==='add'){const r=R.find(x=>x.id===local.act.id);dayList(today).push({id:uid(),slot:local.act.slot,done:false,name:r.name,cal:r.cal,p:r.p,c:r.c,f:r.f,rid:r.id})}
    if(local.act?.type==='water'){S.water=Math.min(S.waterGoal+1000,S.water+250)}
    if(!local.fixed&&!remoteOff){const t=await askRemote();if(t)out={t,mode:'online'}}}
  catch(e){out={t:'Sorry, something went wrong. Please try again.',mode:'local'}}
  pending=false;if(ep!==epoch){save();award();if(tab==='assistant')render();return}
  S.chat.push({r:'a',t:out.t,ids:out.ids,mode:out.mode});S.chat=S.chat.slice(-40);pending=false;save();award();if(tab==='assistant'){render();$('#chatin')?.focus()}}
/* ---------- sheets ---------- */
let lastFocus=null;
function sheet(html){if(!$('#sheet-root .sheet'))lastFocus=document.activeElement;$('#view').inert=true;$('#nav').inert=true;$('#sheet-root').innerHTML=`<div class="scrim" data-act="close"></div><div class="sheet glass" role="dialog" aria-modal="true" tabindex="-1"><div class="grab"></div>${html}</div>`;$('#sheet-root .sheet').focus({preventScroll:true})}
function closeSheet(){stopBarcodeScan();if(!$('#sheet-root .sheet'))return;$('#view').inert=false;$('#nav').inert=false;$('#sheet-root').innerHTML='';if(lastFocus&&document.contains(lastFocus))lastFocus.focus({preventScroll:true});lastFocus=null}
function recipeSheet(id){const r=R.find(x=>x.id===id);if(!r)return;sheet(`<div class="rcard" style="margin-top:0;cursor:default">${art(r)}<div class="shade"></div><div class="meta"><h3>${r.name}</h3><div class="small"><span class="star">★</span> ${r.rating} · ${r.min} min</div></div></div>
 <div class="row mt small" style="flex-wrap:wrap;margin-top:12px"><span class="pill">${r.cal} cal</span><span class="pill">${r.p}g protein</span><span class="pill">${r.c}g carbs</span><span class="pill">${r.f}g fat</span>${r.tags.map(t=>`<span class="pill">${t}</span>`).join('')}</div>
 <h3 class="mt2" style="margin-top:20px">Ingredients</h3><ul class="list">${r.ing.map(i=>`<li>${i}</li>`).join('')}</ul>
 <h3 class="mt2" style="margin-top:20px">Steps</h3><ol class="list">${r.steps.map(i=>`<li>${i}</li>`).join('')}</ol>
 <p class="mut small mt">Nutrition values are estimates. Check labels and allergens yourself.</p>
 <div class="row mt"><button class="btn ghost" data-act="fav" data-id="${r.id}" data-keep="1" aria-pressed="${S.favs.includes(r.id)}">${S.favs.includes(r.id)?'♥ Saved':'♡ Save'}</button><select id="addslot" class="btn ghost" aria-label="Meal slot" style="appearance:none;text-align:center">${SLOTS.map(s=>`<option ${s===r.slot?'selected':''}>${s}</option>`).join('')}</select><button class="btn gold" style="flex:1" data-act="plan-add" data-id="${r.id}">Add to ${sel===today?'today':'plan'}</button></div>`)}
function addMealSheet(){sheet(`<h2>Add Meal</h2><div class="mut small">to ${sel===today?'today':sel}</div>
  <label class="field">Meal<select id="ams">${SLOTS.map(s=>`<option>${s}</option>`).join('')}</select></label>
  <h3 class="mt">From recipes</h3><div style="max-height:200px;overflow:auto;margin-top:8px">${R.map(r=>`<button class="mealrow glass" data-act="plan-add" data-id="${r.id}" data-from="ams">${thumb({rid:r.id})}<div class="t"><b>${r.name}</b><span class="mut small">${r.cal} cal • ${r.p}g protein</span></div>${ic('i-plus')}</button>`).join('')}</div>
  <form id="custom" class="mt"><h3>Or custom</h3><label class="field">Name<input name="name" required maxlength="60"></label><div class="row"><label class="field" style="flex:1">Calories<input name="cal" type="number" min="0" max="3000" required></label><label class="field" style="flex:1">Protein (g)<input name="p" type="number" min="0" max="300" value="0"></label></div><div class="row"><label class="field" style="flex:1">Carbs (g)<input name="c" type="number" min="0" max="500" value="0"></label><label class="field" style="flex:1">Fat (g)<input name="f" type="number" min="0" max="300" value="0"></label></div><button class="btn gold full mt" type="submit">Add</button></form>`)}
function weighSheet(){sheet(`<h2>Log weight</h2><form id="wform"><label class="field">Weight (lbs)<input name="w" type="number" min="50" max="700" step="0.1" required autofocus></label><button class="btn gold full mt" type="submit">Save</button></form><p class="mut small mt">Optional. Stored only on this device.</p>`)}
function bellSheet(){const tip=TIPS[S.tipI%TIPS.length];sheet(`<h2>Rewards &amp; tips</h2><div class="card glass mt tip">${ic('i-bulb')}<div><b>${tip[0]}</b><div class="mut">${tip[1]}</div></div></div><h3 class="mt2" style="margin-top:20px">Unlocked</h3>${S.badges.length?`<div class="badges mt" style="margin-top:10px">${S.badges.map(id=>{const b=BADGES.find(x=>x.id===id);return `<div class="bdg glass on">${ic(b.icon)}<b>${b.name}</b></div>`}).join('')}</div>`:`<p class="mut mt">Nothing yet — log a meal to earn your first reward.</p>`}`)}

/* ---------- AI photo scan ---------- */
async function askScanAI(){
  if(!scanImg)return;
  scanAI={pending:true,err:null,data:null};render(true);
  const ac=new AbortController(),to=setTimeout(()=>ac.abort(),20000);
  try{
    const r=await fetch('api/scan',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({image:scanImg,mime:'image/jpeg'}),signal:ac.signal});
    if(!r.ok){if([404,405,501,503].includes(r.status))remoteOff=true;const j=await r.json().catch(()=>null);scanAI={pending:false,err:j?.error||'The scanner had a problem.',data:null};return}
    const j=await r.json();
    if(!j?.name||j.confidence<=0){scanAI={pending:false,err:'Couldn\'t make out any food in that photo.',data:null};return}
    scanAI={pending:false,err:null,data:{name:j.name,cal:j.cal,p:j.p,c:j.c,f:j.f,confidence:j.confidence,notes:j.notes}};
  }catch(e){scanAI={pending:false,err:e.name==='AbortError'?'The scanner timed out.':'Couldn\'t reach the AI scanner.',data:null}}
  finally{clearTimeout(to);render(true)}
}
/* ---------- barcode scan ---------- */
function openBarcodeSheet(){
  if(!('BarcodeDetector' in window)){sheet(`<h2>Scan Barcode</h2><p class="mut mt">Barcode scanning needs native support (Chrome or Edge on Android/desktop) — not available in this browser.</p><button class="btn gold full mt" data-act="close">OK, I’ll add it manually</button>`);return}
  sheet(`<h2>Scan Barcode</h2><div class="scanframe mt"><video id="bcvideo" playsinline muted autoplay style="width:100%;border-radius:24px;aspect-ratio:4/3;object-fit:cover;background:#000"></video></div><p class="mut small mt" id="bcstatus">Point your camera at a barcode.</p><button class="btn ghost full mt" data-act="close">Cancel</button>`);
  startBarcodeScan();
}
async function startBarcodeScan(){
  try{barcodeStream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}})}
  catch(e){const s=$('#bcstatus');if(s)s.textContent='Camera access was blocked or unavailable.';return}
  const v=$('#bcvideo');if(!v){stopBarcodeScan();return}
  v.srcObject=barcodeStream;
  const det=new window.BarcodeDetector({formats:['ean_13','ean_8','upc_a','upc_e']});
  const tick=async()=>{
    if(!$('#bcvideo')){stopBarcodeScan();return}
    try{const codes=await det.detect(v);if(codes.length){const code=codes[0].rawValue;stopBarcodeScan();closeSheet();lookupBarcode(code);return}}catch(e){}
    barcodeRAF=requestAnimationFrame(tick);
  };
  barcodeRAF=requestAnimationFrame(tick);
}
function stopBarcodeScan(){if(barcodeRAF)cancelAnimationFrame(barcodeRAF);barcodeRAF=null;if(barcodeStream){barcodeStream.getTracks().forEach(t=>t.stop());barcodeStream=null}}
async function lookupBarcode(code){
  toast('Looking up '+code+'…');
  const ac=new AbortController(),to=setTimeout(()=>ac.abort(),10000);
  try{
    const r=await fetch(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=product_name,nutriments,serving_size`,{signal:ac.signal});
    const j=await r.json();
    if(j?.status!==1||!j.product){toast('No product found for that barcode.');openAddFromBarcode(code,null);return}
    const nu=j.product.nutriments||{};
    openAddFromBarcode(code,{name:j.product.product_name||('Product '+code),serving:j.product.serving_size||'',per100:{cal:nu['energy-kcal_100g'],p:nu.proteins_100g,c:nu.carbohydrates_100g,f:nu.fat_100g}});
  }catch(e){toast('Lookup timed out.');openAddFromBarcode(code,null)}
  finally{clearTimeout(to)}
}
function openAddFromBarcode(code,info){
  const per=info?.per100||{},name=info?.name||('Barcode '+code);
  sheet(`<h2>Add from barcode</h2><div class="mut small">${esc(code)}${info?.serving?' · serving on label: '+esc(info.serving):''}</div>
   <form id="bcform" class="mt"><label class="field">Name<input name="name" required maxlength="60" value="${esc(name)}"></label>
   <label class="field">Meal<select name="slot">${SLOTS.map(s=>`<option>${s}</option>`).join('')}</select></label>
   <p class="mut small mt">${info?'Values are per 100g from Open Food Facts — edit them to match the amount you actually ate.':'Not found in Open Food Facts — enter the values from the label.'}</p>
   <div class="row"><label class="field" style="flex:1">Calories<input name="cal" type="number" min="0" max="3000" required value="${Math.round(per.cal||0)}"></label><label class="field" style="flex:1">Protein (g)<input name="p" type="number" min="0" max="300" value="${Math.round(per.p||0)}"></label></div>
   <div class="row"><label class="field" style="flex:1">Carbs (g)<input name="c" type="number" min="0" max="500" value="${Math.round(per.c||0)}"></label><label class="field" style="flex:1">Fat (g)<input name="f" type="number" min="0" max="300" value="${Math.round(per.f||0)}"></label></div>
   <button class="btn gold full mt" type="submit">Add to ${sel===today?'today':sel}</button></form>`);
}
/* ---------- profile / TDEE goal calculator ---------- */
function profileSheet(){
  const pr=S.profile||{sex:'other',age:30,heightCm:170,weightKg:70,activity:'moderate',rateLb:0,units:'metric'};
  const r1=x=>Math.round(x*10)/10;
  sheet(`<h2>Calculate my goal</h2><p class="mut small">Mifflin-St Jeor is a population-average formula, not a measurement of you — treat the result as a starting point, not a verdict.</p>
  <form id="profileform" class="mt">
   <label class="field">Sex (used by the formula only)<select name="sex"><option value="female" ${pr.sex==='female'?'selected':''}>Female</option><option value="male" ${pr.sex==='male'?'selected':''}>Male</option><option value="other" ${pr.sex==='other'?'selected':''}>Other / prefer not to say</option></select></label>
   <div class="row"><label class="field" style="flex:1">Age<input name="age" type="number" min="14" max="90" required value="${pr.age}"></label></div>
   <div class="row"><label class="field" style="flex:1">Weight<input name="weight" type="number" min="1" step="0.1" required value="${pr.units==='us'?r1(NZCalc.kgToLbs(pr.weightKg)):pr.weightKg}"></label><label class="field" style="width:84px">Unit<select name="wunit"><option value="kg" ${pr.units!=='us'?'selected':''}>kg</option><option value="lb" ${pr.units==='us'?'selected':''}>lb</option></select></label></div>
   <div class="row"><label class="field" style="flex:1">Height<input name="height" type="number" min="1" step="0.1" required value="${pr.units==='us'?r1(NZCalc.cmToIn(pr.heightCm)):pr.heightCm}"></label><label class="field" style="width:84px">Unit<select name="hunit"><option value="cm" ${pr.units!=='us'?'selected':''}>cm</option><option value="in" ${pr.units==='us'?'selected':''}>in</option></select></label></div>
   <label class="field">Activity level<select name="activity">${NZCalc.ACTIVITY.map(x=>`<option value="${x[0]}" ${pr.activity===x[0]?'selected':''}>${x[1]}</option>`).join('')}</select></label>
   <label class="field">Goal pace (lb/week — negative loses, positive gains, 0 maintains)<input name="rate" type="number" step="0.25" value="${pr.rateLb}"></label>
   <p class="mut small mt" style="margin-top:8px">Capped at &plusmn;2 lb/week either way — faster than that isn't a safe target.</p>
   <button class="btn gold full mt" type="submit">Calculate &amp; set as my goal</button></form>`);
}

/* ---------- actions ---------- */
function addMeal(slot,o){dayList(sel).push({id:uid(),slot,done:false,...o});save();award();closeSheet();render(true);toast('Added to '+slot)}
function repeatDay(){
  const d=new Date(sel+'T12:00');d.setDate(d.getDate()-1);const prev=iso(d),src=dayMeals(prev);
  if(!src.length){toast('No meals logged on '+prev+' to repeat');return}
  src.forEach(m=>dayList(sel).push({id:uid(),slot:m.slot,done:false,name:m.name,cal:m.cal,p:m.p,c:m.c,f:m.f,rid:m.rid}));
  save();award();render(true);toast('Repeated '+src.length+' meal'+(src.length>1?'s':'')+' from yesterday');
}
function autofillWeek(){
  const days=weekDays();let seedn=[...sel].reduce((a,c)=>a*31+c.charCodeAt(0),11);
  const rnd=()=>((seedn=(seedn*1103515245+12345)&0x7fffffff)/0x7fffffff);
  const target={Breakfast:S.goalCal*0.25,Lunch:S.goalCal*0.3,Dinner:S.goalCal*0.35,Snack:S.goalCal*0.1};
  let lastId=null,filled=0;
  days.forEach(d=>{const key=iso(d);SLOTS.forEach(slot=>{
    const list=dayList(key);if(list.some(m=>m.slot===slot))return;
    let cand=R.filter(r=>r.slot===slot&&r.id!==lastId);if(!cand.length)cand=R.filter(r=>r.slot===slot);if(!cand.length)return;
    cand=cand.slice().sort((a,b)=>Math.abs(a.cal-target[slot])-Math.abs(b.cal-target[slot]));
    const top=cand.slice(0,Math.min(3,cand.length)),r=top[Math.floor(rnd()*top.length)];
    list.push({id:uid(),slot,done:false,name:r.name,cal:r.cal,p:r.p,c:r.c,f:r.f,rid:r.id});lastId=r.id;filled++;
  })});
  save();award();render(true);toast(filled?('Auto-filled '+filled+' meal'+(filled>1?'s':'')+' for the week'):'This week already has meals planned');
}
function exportData(){
  try{const blob=new Blob([JSON.stringify(S,null,2)],{type:'application/json'}),a=document.createElement('a');
    a.href=URL.createObjectURL(blob);a.download='nutrizen-data-'+today+'.json';document.body.appendChild(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(a.href),1000);toast('Data exported');
  }catch(e){toast('Could not export data')}
}
function readResized(file,maxW,cb){
  const img=new Image(),u=URL.createObjectURL(file);
  img.onload=()=>{const c=document.createElement('canvas'),k=Math.min(1,maxW/img.width);c.width=img.width*k;c.height=img.height*k;c.getContext('2d').drawImage(img,0,0,c.width,c.height);const data=c.toDataURL('image/jpeg',.6);URL.revokeObjectURL(u);cb(data)};
  img.onerror=()=>{toast('Could not read that image');URL.revokeObjectURL(u)};
  img.src=u;
}
const A={
 goto:e=>{closeSheet();go(e.v);if(e.focus)setTimeout(()=>$('#q')?.focus(),50)},
 noop:()=>{},close:closeSheet,
 recipe:e=>recipeSheet(e.id),
 day:e=>{sel=e.d;render(true)},today:()=>{sel=today;render(true)},
 done:(e,el)=>{const m=dayMeals(sel).find(x=>x.id===e.id);m.done=!m.done;let xp=false;const beforeLv=Math.floor(S.xp/100);if(m.done&&!m.xpd){m.xpd=true;S.xp+=10;xp=true;xpPop(10,el)}save();award();render(true);afterXpRender(beforeLv);if(m.done)toast(xp?'Logged · +10 XP':'Logged')},
 rm:e=>{S.meals[sel]=dayMeals(sel).filter(x=>x.id!==e.id);save();render(true);toast('Removed')},
 addmeal:addMealSheet,weigh:weighSheet,bell:bellSheet,
 water:(e,el)=>{const beforeLv=Math.floor(S.xp/100);S.water=Math.min(S.waterGoal+1000,S.water+250);S.xp+=2;xpPop(2,el);save();award();render(true);afterXpRender(beforeLv);toast('+250 ml water')},
 tip:()=>{S.tipI++;save();render(true)},
 rf:e=>{rf=e.v;render(true)},
 sub:e=>{sub=e.v;render()},range:e=>{range=e.v;render(true)},
 fav:(e,el)=>{const i=S.favs.indexOf(e.id);i<0?S.favs.push(e.id):S.favs.splice(i,1);save();award();if(e.keep){recipeSheet(e.id);render(true)}else{el.classList.toggle('on',i<0);el.setAttribute('aria-pressed',i<0)}toast(i<0?'Saved to favourites':'Removed from favourites');if(rf==='Favorites'&&!e.keep)render(true)},
 'plan-add':(e)=>{const r=R.find(x=>x.id===e.id),slot=$('#'+(e.from||'addslot'))?.value||r.slot;addMeal(slot,{name:r.name,cal:r.cal,p:r.p,c:r.c,f:r.f,rid:r.id})},
 join:e=>{const i=S.joined.indexOf(e.id);i<0?S.joined.push(e.id):S.joined.splice(i,1);save();award();render(true);toast(i<0?'Challenge joined':'Left challenge')},
 reset:()=>{if(confirm('Reset all NutriZen data on this device?')){S=seed();save();sel=today;go('home');toast('Demo data reset')}},
 rescan:()=>{scanImg=null;scanAI=null;render()},
 scanai:()=>askScanAI(),
 barcode:()=>openBarcodeSheet(),
 repeatday:()=>repeatDay(),
 autofill:()=>autofillWeek(),
 profile:()=>profileSheet(),
 export:()=>exportData(),
 importbtn:()=>$('#importfile')?.click(),
 addphoto:()=>$('#pfile')?.click(),
 delphoto:e=>{S.photos=S.photos.filter(x=>x.id!==e.id);save();render(true);toast('Photo removed')},
 ask:e=>send(e.q),
 clearchat:()=>{epoch++;S.chat=[];pending=false;save();render()}
};
document.addEventListener('click',ev=>{const el=ev.target.closest('[data-act]');if(!el)return;A[el.dataset.act]?.({...el.dataset},el)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeSheet()});
document.addEventListener('input',e=>{if(e.target.id==='q'){q=e.target.value;clearTimeout(input.t);input.t=setTimeout(()=>{$('#rlist').innerHTML=rlist(R.filter(r=>(rf==='All'||(rf==='Favorites'?S.favs.includes(r.id):r.tags.includes(rf)))&&(!q||(r.name+r.tags.join(' ')+r.ing.join(' ')).toLowerCase().includes(q.toLowerCase()))))},120)}});
const input={};
document.addEventListener('change',e=>{
 const id=e.target.id;
 if(id==='file'){const f=e.target.files[0];if(!f)return;scanAI=null;readResized(f,360,data=>{scanImg=data;render()})}
 else if(id==='pfile'){const f=e.target.files[0];if(!f)return;readResized(f,480,data=>{S.photos.push({id:uid(),d:today,img:data});save();award();render(true);toast('Progress photo added')});e.target.value=''}
 else if(id==='importfile'){const f=e.target.files[0];if(!f)return;const reader=new FileReader();
  reader.onload=()=>{try{const parsed=JSON.parse(reader.result);if(!parsed||typeof parsed!=='object'||Array.isArray(parsed))throw new Error('bad');S=sanitize(parsed);sel=today;save();go('home');toast('Data imported')}catch(err){toast('That file isn\'t a valid NutriZen export')}};
  reader.onerror=()=>toast('Could not read that file');reader.readAsText(f);e.target.value=''}
});
document.addEventListener('submit',e=>{e.preventDefault();const f=e.target,d=Object.fromEntries(new FormData(f));
 if(f.id==='custom')addMeal($('#ams').value,{name:d.name.trim(),cal:+d.cal,p:+d.p||0,c:+d.c||0,f:+d.f||0});
 else if(f.id==='wform'){S.weights=S.weights.filter(x=>x.d!==today);S.weights.push({d:today,w:+d.w});S.weights.sort((a,b)=>a.d<b.d?-1:1);save();closeSheet();render(true);toast('Weight logged')}
 else if(f.id==='goalform'){S.goal={lbs:+d.lbs,weeks:+d.weeks};S.goalCal=+d.cal;S.goalP=+d.p;S.goalSet=true;save();award();render(true);toast(S.goal.lbs/S.goal.weeks>2?'Saved — that\'s a fast pace, go gently':'Goal saved')}
 else if(f.id==='profileform'){
  const weightKg=d.wunit==='lb'?NZCalc.lbsToKg(+d.weight):+d.weight,heightCm=d.hunit==='in'?NZCalc.inToCm(+d.height):+d.height;
  const age=+d.age,sex=d.sex,activity=d.activity,rawRate=+d.rate||0;
  if(!(weightKg>0)||!(heightCm>0)||!(age>0)){toast('Please fill in valid numbers');return}
  const b=NZCalc.bmr(weightKg,heightCm,age,sex),td=NZCalc.tdee(b,activity),g=NZCalc.calorieGoal(td,rawRate),mac=NZCalc.macroSplit(g.cal,weightKg);
  S.profile={sex,age,heightCm,weightKg,activity,rateLb:g.rateUsed,units:(d.wunit==='lb'||d.hunit==='in')?'us':'metric'};
  S.goalCal=g.cal;S.goalP=mac.p;S.goalC=mac.c;S.goalF=mac.f;S.goalSet=true;save();award();closeSheet();render(true);
  toast((g.wasClamped?'Pace capped at a safe 2 lb/week. ':'')+'Goal set: '+g.cal+' cal/day, '+mac.p+'g protein')
 }
 else if(f.id==='bcform'){addMeal(d.slot,{name:d.name.trim(),cal:+d.cal,p:+d.p||0,c:+d.c||0,f:+d.f||0})}
 else if(f.id==='chatform'){const i=$('#chatin');const v=i.value;i.value='';send(v)}
 else if(f.id==='scanform'){const img=scanImg;scanImg=null;const beforeLv=Math.floor(S.xp/100);dayList(sel).push({id:uid(),slot:d.slot,name:d.name.trim(),cal:+d.cal,p:+d.p||0,c:+d.c||0,f:+d.f||0,done:true,img,xpd:true});S.xp+=10;xpPop(10,f.querySelector('button[type=submit]'));save();award();go('plan');afterXpRender(beforeLv);toast('Meal logged')}
});
award();buildNav();render();
})();
