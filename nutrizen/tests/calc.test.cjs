// Unit tests for calc.js (TDEE/macro goal calculator, units, streaks). Run: node nutrizen/tests/calc.test.cjs
const vm=require('vm'),fs=require('fs'),path=require('path'),assert=require('assert');
const ctx={window:{}};ctx.globalThis=ctx;vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname,'..','calc.js'),'utf8'),ctx);
const C=ctx.window.NZCalc;
let n=0;const t=(name,fn)=>{fn();n++;console.log('ok',name)};

t('bmr matches Mifflin-St Jeor for male/female, other is the midpoint',()=>{
  const kg=70,cm=175,age=30;
  const m=C.bmr(kg,cm,age,'male'),f=C.bmr(kg,cm,age,'female'),o=C.bmr(kg,cm,age,'other');
  assert.strictEqual(m,10*kg+6.25*cm-5*age+5);
  assert.strictEqual(f,10*kg+6.25*cm-5*age-161);
  assert.strictEqual(o,(m+f)/2);
});
t('activity factors scale tdee',()=>{
  const b=1500;
  assert.strictEqual(C.tdee(b,'sedentary'),b*1.2);
  assert.strictEqual(C.tdee(b,'veryActive'),b*1.9);
  assert.strictEqual(C.tdee(b,'not-a-level'),b*1.2,'unknown level falls back to sedentary rather than guessing');
});
t('calorie goal clamps pace to +/-2 lb/week and never below 1200',()=>{
  const g=C.calorieGoal(3000,-5);assert(g.wasClamped);assert.strictEqual(g.rateUsed,-2);assert.strictEqual(g.cal,3000-1000);
  const low=C.calorieGoal(1000,-2);assert.strictEqual(low.cal,1200,'floor protects against an unsafe low target');
  const maint=C.calorieGoal(2200,0);assert.strictEqual(maint.cal,2200);assert(!maint.wasClamped);
});
t('macro split adds up to the calorie goal within rounding',()=>{
  const cal=2000,kg=70,{p,c,f}=C.macroSplit(cal,kg);
  assert.strictEqual(p,Math.round(kg*1.8));
  assert(Math.abs(p*4+c*4+f*9-cal)<=5);
});
t('unit round-trips',()=>{
  assert(Math.abs(C.kgToLbs(C.lbsToKg(150))-150)<1e-9);
  assert(Math.abs(C.cmToIn(C.inToCm(70))-70)<1e-9);
});
t('streak counts consecutive logged days and tolerates an unlogged today',()=>{
  const iso=d=>d.toISOString().slice(0,10);
  const today=new Date();const y=(k)=>{const d=new Date(today);d.setDate(d.getDate()-k);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
  const T=y(0);
  const meals={[y(1)]:[{done:true}],[y(2)]:[{done:true}],[y(3)]:[{done:false}]};
  assert.strictEqual(C.streak(meals,T),2,'today has nothing yet, so streak counts back from yesterday');
  meals[T]=[{done:true}];assert.strictEqual(C.streak(meals,T),3,'logging today extends it');
  meals[y(1)]=[{done:false}];assert.strictEqual(C.streak({[T]:[{done:true}]},T),1,'a gap stops the count');
  assert.strictEqual(C.streak({},T),0);
});
console.log(n,'passed');
