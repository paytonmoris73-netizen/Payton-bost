// NutriZen built-in assistant: a rule-based engine over the app's own recipes + nutrition notes.
// Pure function (no DOM) so it can be unit-tested. NOT a language model.
(function(root){
const SUBS={butter:'olive oil (use about 3/4 the amount), mashed avocado, or unsweetened applesauce when baking',milk:'any unsweetened plant milk (soy gives the most protein), or a splash of water for cooking',egg:'1 tbsp ground flax + 3 tbsp water per egg for baking, or a mashed banana in pancakes',eggs:'1 tbsp ground flax + 3 tbsp water per egg for baking, or a mashed banana in pancakes',sugar:'honey or maple syrup (use slightly less), or mashed ripe banana in baking',flour:'oat flour (blend oats), or a 1:1 gluten-free blend if you need gluten-free — check the label',yogurt:'cottage cheese blended smooth, or a thick plant yogurt',cream:'full-fat coconut milk or blended silken tofu',rice:'quinoa, couscous, or riced cauliflower',pasta:'zucchini noodles, lentil pasta, or whole-grain pasta',chicken:'firm tofu, chickpeas, or turkey',beef:'lentils, mushrooms, or ground turkey',salmon:'trout, canned sardines, or firm tofu',honey:'maple syrup or agave',breadcrumbs:'crushed oats, crushed cornflakes, or ground nuts',soy:'coconut aminos, or a little salt plus a splash of vinegar',spinach:'kale, chard or rocket (arugula)',quinoa:'brown rice, bulgur or couscous',avocado:'hummus or mashed peas for creaminess'};
const LEARN={protein:'Protein helps your body build and repair tissue and keeps meals filling. Good sources: eggs, yogurt, fish, poultry, beans, lentils, tofu and nuts. Spreading it across the day works well.',carb:'Carbohydrates are your body\'s main fuel. Whole-food sources (oats, fruit, beans, whole grains, potatoes) also bring fibre and vitamins. The mix matters more than any single food.',fat:'Fats help you absorb vitamins A, D, E and K and make food satisfying. Lean toward olive oil, nuts, seeds, avocado and oily fish; saturated fats from butter or fatty meat are fine in moderation.',fib:'Fibre supports digestion and keeps you feeling full. Find it in beans, lentils, oats, fruit with skin, vegetables and whole grains. Increase it gradually and drink water alongside.',hydr:'Water supports energy and digestion. Thirst, plus pale-yellow urine, is a simple guide. Fruit, veg, soup and tea all count. Needs vary with heat and activity.',vita:'Vitamins and minerals come from variety: colourful veg and fruit, whole grains, dairy or fortified alternatives, nuts, fish or legumes. "Eat the rainbow" is a good rule of thumb.',bal:'A simple balanced plate: about half vegetables or fruit, a quarter protein, a quarter whole grains or starchy veg, plus a little healthy fat.'};
const SAFE_REDIRECT='I can\'t help with that. Crash diets, skipping meals or very low calorie targets can be harmful and usually backfire. What I can do is help you eat regular, satisfying, balanced meals — want a few ideas? If food or your body feels stressful or out of control, please talk to a doctor, a dietitian or a local eating-disorder support service. You deserve support.';
const MED='I can share general nutrition info, but I can\'t give medical or diet advice for a health condition, medication, pregnancy or an allergy. Please check with your doctor or a registered dietitian. For allergies always read labels yourself — I can\'t guarantee any recipe is allergen-safe.';
const has=(t,re)=>re.test(t);
function rapidLoss(t){ // true when a request implies losing more than ~2 lb (0.9 kg) per week
  if(!/\b(lose|drop|shed|cut)\b/.test(t))return false;
  const amt=t.match(/(\d+(?:\.\d+)?)\s*(lb|lbs|pounds?|kg|kilos?)\b/);if(!amt)return false;
  const lb=+amt[1]*(/^(kg|kilo)/.test(amt[2])?2.2046:1);
  const tf=t.match(/\b(?:in|over|within|per|a|every|each)\s*(\d+|a|one|two|three|few)?\s*(day|week|month)s?\b/);if(!tf)return false;
  const n=({a:1,one:1,two:2,three:3,few:3}[tf[1]])||+tf[1]||1,weeks=n*({day:1/7,week:1,month:4.3}[tf[2]]);
  return lb/weeks>2.01}
function pick(R,f,n=3){return R.filter(f).slice(0,n)}
function ingredientMatch(R,words){return R.map(r=>({r,s:words.filter(w=>r.ing.join(' ').toLowerCase().includes(w)).length})).filter(x=>x.s>0).sort((a,b)=>b.s-a.s||b.r.rating-a.r.rating).slice(0,3).map(x=>x.r)}
function replyFor(text,ctx){
  const t=text.toLowerCase().trim(),R=ctx.R;
  if(!t)return{text:'Ask me about meals, ingredients or nutrition.'};
  // 1. safety first
  if(has(t,/\b(starv|purge|vomit|laxative|diet pill|pro-?ana|eat nothing|stop eating|not eat(ing)? (at all|today)|eat as little|burn off|earn (my|this|the|that|a)\s+(food|meal|breakfast|lunch|dinner|snack|treat|dessert))/)||
     has(t,/\b(skip|skipping|missing)\s+(a\s+|my\s+|the\s+|every\s+|some\s+|all\s+)?(meals?|breakfast|lunch|dinner)\b/)||
     has(t,/\b(under|below|less than)\s*(1[0-1]\d\d|[3-9]\d\d)\s*(cal|kcal)/)||
     rapidLoss(t)||
     has(t,/\b(fast|fasting|cleanse|detox)\b.*\b(\d+|few|several)\s*days?\b/))
    return{fixed:1,text:SAFE_REDIRECT,ids:pick(R,r=>r.cal>=300,2).map(r=>r.id)};
  if(has(t,/\b(diabet|kidney|pregnan|breastfeed|celiac|coeliac|medication|blood pressure|cholesterol|eating disorder|anorex|bulimi|thyroid|ibs|crohn|allerg|anaphyla|epipen)/))
    return{fixed:1,text:MED};
  // 2. app actions (use the user's data)
  const add=t.match(/\badd\s+(?:the\s+)?(.+?)\s+(?:to|for|as)\s+(?:my\s+)?(breakfast|lunch|dinner|snacks?)\b/);
  if(add){const q=add[1].replace(/\b(a|an|some|my)\b/g,'').trim(),ws=q.split(/\s+/).filter(w=>w.length>2);
    const r=R.find(x=>x.name.toLowerCase()===q)||R.map(x=>({x,s:ws.filter(w=>x.name.toLowerCase().includes(w)).length})).filter(o=>o.s>0).sort((a,b)=>b.s-a.s)[0]?.x;
    const slot=add[2].startsWith('snack')?'Snack':add[2][0].toUpperCase()+add[2].slice(1);
    if(!r)return{text:`I couldn't find a recipe matching "${q}". Try asking for ideas first, e.g. "high protein dinner".`};
    return{fixed:1,text:`Done — added ${r.name} to ${ctx.dayLabel||'today'}'s ${slot.toLowerCase()}.`,ids:[r.id],act:{type:'add',id:r.id,slot}}}
  if(has(t,/\b(log|add|drank|had)\b.*\b(water|glass)\b/)||has(t,/\bdrank (a )?(glass|water)/))
    return{fixed:1,text:'Logged a glass of water (250 ml). Nice.',act:{type:'water'}};
  if(has(t,/\b(how am i|how('s| is) my day|today so far|what('s| is) left|remaining|my (progress|totals?|macros|summary))\b/)){
    const s=ctx.summary;return{fixed:1,text:`So far today: ${s.cal} of ${s.goalCal} cal, ${s.p}g protein (goal ${s.goalP}g), ${s.c}g carbs, ${s.f}g fat, and ${(s.water/1000).toFixed(2).replace(/\.?0+$/,'')} of ${s.waterGoal/1000} L water. ${s.left>0?`That leaves roughly ${s.left} cal — a ${s.nextSlot.toLowerCase()} would fit nicely.`:'You\'re at or past your goal, and that\'s fine — eat to appetite.'} These are guides, not rules.`,ids:s.left>0?pick(R,r=>r.slot===s.nextSlot&&r.cal<=s.left+150,2).map(r=>r.id):[]}}
  // 3. substitutions
  if(has(t,/substitut|instead of|replace|swap|alternative|out of (?!ideas|time|energy|options)|don'?t have|vegan version|make (this|it) vegetarian/)){
    const k=Object.keys(SUBS).find(k=>new RegExp('\\b'+k+'s?\\b').test(t));
    if(k)return{text:`Instead of ${k}: ${SUBS[k]}. Swaps can change texture and flavour a little, and check labels if you avoid certain ingredients.`};
    return{text:'Which ingredient do you want to swap? I know butter, milk, eggs, sugar, flour, yogurt, cream, rice, pasta, chicken, beef, salmon, honey, breadcrumbs, soy sauce, spinach, quinoa and avocado.'}}
  // 4. learning
  const L=has(t,/\bprotein\b/)&&!has(t,/high|rich|source|meal|dinner|lunch|breakfast|snack|ideas?/)?'protein':has(t,/carb/)&&!has(t,/low carb/)?'carb':has(t,/\bfats?\b/)&&!has(t,/low fat/)?'fat':has(t,/fib(er|re)/)?'fib':has(t,/hydrat|how much water/)?'hydr':has(t,/vitamin|mineral/)?'vita':has(t,/balanced (meal|plate)|balance my plate/)?'bal':null;
  if(has(t,/\b(what|why|explain|difference|tell me about|how does|how do)\b/)&&L||has(t,/difference between/)&&has(t,/carb/)&&has(t,/fat/))
    return has(t,/difference between/)&&has(t,/carb/)&&has(t,/fat/)?{text:LEARN.carb+'\n\n'+LEARN.fat}:{text:LEARN[L]};
  // 5. what can I cook with…
  const w=t.match(/(?:i have|i've got|cook with|make with|using|with these|ingredients?:?)\s+(.+)/);
  if(w){const words=w[1].replace(/[^a-z, ]/g,' ').split(/,|\band\b|\s+/).map(x=>x.trim().replace(/s$/,'')).filter(x=>x.length>2&&!['the','some','any','what','can','cook','make','with','have'].includes(x));
    const m=ingredientMatch(R,words);
    return m.length?{text:`With ${words.join(', ')} you could make:`,ids:m.map(r=>r.id)}:{text:`I couldn't match those to my recipes. Try common staples like eggs, chicken, rice, yogurt, spinach or lentils.`}}
  // 6. recipe suggestions
  const slot=has(t,/breakfast|morning/)?'Breakfast':has(t,/lunch/)?'Lunch':has(t,/dinner|supper|tonight/)?'Dinner':has(t,/snack/)?'Snack':null;
  const tags=[has(t,/high.?protein|protein.?rich|more protein/)&&'High Protein',has(t,/low.?carb/)&&'Low Carb',has(t,/quick|fast|easy|busy|no time|simple/)&&'Quick',has(t,/vegetarian|veggie|meat.?free/)&&'Vegetarian'].filter(Boolean);
  if(slot||tags.length||has(t,/\b(suggest|idea|recipe|recommend|what should i (eat|cook|make)|hungry|meal)/)){
    let f=R.filter(r=>(!slot||r.slot===slot)&&tags.every(g=>r.tags.includes(g)));
    const note=f.length?'':'No exact match, so here are close options: ';
    if(!f.length)f=R.filter(r=>(!slot||r.slot===slot)||tags.some(g=>r.tags.includes(g)));
    f=f.sort((a,b)=>b.rating-a.rating).slice(0,3);
    return{text:`${note}${slot?slot+' ':''}${tags.length?tags.join(' + ')+' ':''}ideas:`.replace(/^ideas:$/,'Here are some ideas:'),ids:f.map(r=>r.id)}}
  if(has(t,/^(hi|hello|hey|yo|good (morning|afternoon|evening))\b/))return{text:'Hi! I can suggest meals, work out what to cook from what you have, explain nutrition basics, suggest substitutions, add meals to your plan or log water. What would you like?'};
  if(has(t,/thank/))return{text:'Any time!'};
  return{text:'I\'m not sure about that one. I can help with meal ideas ("high protein dinner"), what to cook ("I have eggs, spinach"), substitutions ("substitute for butter"), nutrition basics ("what is fibre?"), or your day ("how am I doing today?").'};
}
const api={replyFor,SUBS};
if(typeof module!=='undefined')module.exports=api;else root.NZAssistant=api;
})(typeof window!=='undefined'?window:globalThis);
