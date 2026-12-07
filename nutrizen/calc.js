// Pure nutrition math: TDEE/macro goal calculator, unit conversion, streaks.
// No DOM, so it is unit-testable in Node. Formulas are well-known estimates
// (Mifflin-St Jeor + activity multipliers), not measured facts about any
// individual — always labelled as such in the UI.
(function(root){
const ACTIVITY=[
  ['sedentary','Little or no exercise',1.2],
  ['light','Light exercise 1-3 days/week',1.375],
  ['moderate','Moderate exercise 3-5 days/week',1.55],
  ['active','Hard exercise 6-7 days/week',1.725],
  ['veryActive','Very hard exercise or physical job',1.9]
];
const lbsToKg=lb=>lb*0.45359237;
const kgToLbs=kg=>kg/0.45359237;
const inToCm=i=>i*2.54;
const cmToIn=cm=>cm/2.54;

// Mifflin-St Jeor BMR. sex: 'male' | 'female' | 'other' (other = midpoint of
// the male/female offset — there is no validated third-category formula, so
// this is a deliberate approximation, not a hidden fact).
function bmr(kg,cm,age,sex){
  const base=10*kg+6.25*cm-5*age;
  return sex==='male'?base+5:sex==='female'?base-161:base-78;
}
function activityFactor(level){const a=ACTIVITY.find(x=>x[0]===level);return a?a[2]:1.2}
function tdee(bmrVal,level){return bmrVal*activityFactor(level)}

// rateLb: lb/week, positive = gain, negative = lose, 0 = maintain.
// ~3500 kcal per lb of body mass over a week ≈ 500 kcal/day per lb/week.
// Clamped to +/-2 lb/week (same pace limit the goal form already warns about).
function calorieGoal(tdeeVal,rateLb){
  const clamped=Math.max(-2,Math.min(2,rateLb));
  const cal=Math.max(1200,Math.round(tdeeVal+clamped*500));
  return {cal,rateUsed:clamped,wasClamped:clamped!==rateLb};
}
// Protein scaled to body weight (1.8 g/kg is a common general-fitness target),
// fat at 25% of calories, carbs fill the remainder. Estimates, not prescriptions.
function macroSplit(cal,kg){
  const p=Math.round(kg*1.8);
  const f=Math.round(cal*0.25/9);
  const c=Math.max(0,Math.round((cal-(p*4+f*9))/4));
  return{p,c,f};
}

const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
// Consecutive days (ending today, or yesterday if today has nothing logged
// yet so the streak doesn't look reset before you've had a chance to log).
function streak(mealsByDay,todayISO){
  let d=new Date(todayISO+'T12:00');
  const hasDone=k=>Array.isArray(mealsByDay[k])&&mealsByDay[k].some(m=>m.done);
  if(!hasDone(iso(d)))d.setDate(d.getDate()-1);
  let n=0;
  for(;;){const k=iso(d);if(!hasDone(k))break;n++;d.setDate(d.getDate()-1)}
  return n;
}

const api={ACTIVITY,bmr,activityFactor,tdee,calorieGoal,macroSplit,lbsToKg,kgToLbs,inToCm,cmToIn,streak};
if(typeof module!=='undefined')module.exports=api;else root.NZCalc=api;
})(typeof window!=='undefined'?window:globalThis);
