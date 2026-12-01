// Recipe + tips data. Nutrition values are approximate, for logging convenience.
window.RECIPES = [
 {id:'r1',name:'Greek Yogurt Bowl',cal:320,p:28,c:34,f:8,min:5,rating:4.8,reviews:'12k',tags:['High Protein','Quick','Vegetarian'],slot:'Breakfast',pal:['#f3efe6','#c0392b','#2b3a8c','#e8bb69','#7fb069'],ing:['1 cup Greek yogurt','1/2 cup mixed berries','1 tbsp honey','2 tbsp granola'],steps:['Spoon yogurt into a bowl.','Top with berries and granola.','Drizzle with honey and serve.']},
 {id:'r2',name:'Grilled Chicken Bowl',cal:450,p:40,c:38,f:14,min:25,rating:4.9,reviews:'18k',tags:['High Protein'],slot:'Lunch',pal:['#e9dcc3','#7fb069','#d9534f','#e8bb69','#3f7d4e'],ing:['150g chicken breast','1/2 cup cooked quinoa','Cherry tomatoes','Cucumber','Olive oil, lemon'],steps:['Season chicken and grill 6–7 min per side until it reaches 74°C / 165°F inside.','Rest 5 minutes, then slice.','Assemble over quinoa with vegetables, finish with oil and lemon.']},
 {id:'r3',name:'Salmon with Quinoa',cal:520,p:42,c:36,f:22,min:25,rating:4.7,reviews:'9k',tags:['High Protein'],slot:'Dinner',pal:['#e8dcc6','#e0703c','#7fb069','#c9a86a','#3f7d4e'],ing:['150g salmon fillet','3/4 cup cooked quinoa','Broccoli','Lemon','Olive oil'],steps:['Roast salmon at 200°C / 400°F for 10–12 min until it flakes and reaches 63°C / 145°F.','Steam broccoli 4 min.','Serve over quinoa with lemon.']},
 {id:'r4',name:'Teriyaki Chicken Bowl',cal:540,p:38,c:52,f:15,min:25,rating:4.9,reviews:'24k',tags:['High Protein'],slot:'Dinner',top:true,pal:['#efe6d2','#b5651d','#7fb069','#f0c24b','#8a4b1f'],ing:['150g chicken thigh','1 cup cooked rice','2 tbsp teriyaki sauce','Broccoli','Sesame seeds'],steps:['Sear chicken until golden and cooked through (74°C / 165°F).','Add teriyaki sauce and glaze 2 min.','Serve over rice with steamed broccoli and sesame.']},
 {id:'r5',name:'Avocado Power Salad',cal:380,p:14,c:22,f:28,min:15,rating:4.8,reviews:'18k',tags:['Low Carb','Quick','Vegetarian'],slot:'Lunch',pal:['#e4ecd2','#7fb069','#d9534f','#e8d36a','#3f7d4e'],ing:['1 avocado','Mixed greens','Cherry tomatoes','Chickpeas','Lemon dressing'],steps:['Toss greens and tomatoes with dressing.','Add chickpeas and sliced avocado.','Serve right away.']},
 {id:'r6',name:'Veggie Egg Scramble',cal:290,p:22,c:8,f:19,min:10,rating:4.6,reviews:'6k',tags:['Low Carb','High Protein','Quick','Vegetarian'],slot:'Breakfast',pal:['#f5e9b8','#f0c24b','#7fb069','#d9534f','#c9a86a'],ing:['3 eggs','Spinach','Bell pepper','1 tsp olive oil'],steps:['Sauté pepper 2 min.','Add whisked eggs and spinach.','Cook gently until set (eggs should be fully firm).']},
 {id:'r7',name:'Berry Oat Smoothie',cal:260,p:12,c:44,f:5,min:5,rating:4.5,reviews:'4k',tags:['Quick','Vegetarian'],slot:'Snack',pal:['#e9c9e0','#8e44ad','#c0392b','#f3efe6','#2b3a8c'],ing:['1 cup milk or alternative','1/2 cup oats','1 cup frozen berries','1/2 banana'],steps:['Blend everything until smooth.','Add a splash of milk if thick.']},
 {id:'r8',name:'Zucchini Turkey Skillet',cal:410,p:36,c:14,f:24,min:20,rating:4.6,reviews:'5k',tags:['Low Carb','High Protein'],slot:'Dinner',pal:['#e6dcc4','#a9743a','#7fb069','#d9534f','#3f7d4e'],ing:['150g ground turkey','1 zucchini','Garlic','Tomato paste','Parmesan'],steps:['Brown turkey fully (74°C / 165°F).','Add zucchini and garlic, cook 5 min.','Stir in tomato paste, top with parmesan.']},
 {id:'r9',name:'Lentil Veggie Soup',cal:340,p:18,c:50,f:6,min:35,rating:4.7,reviews:'8k',tags:['High Protein','Vegetarian'],slot:'Lunch',pal:['#e2c28a','#b5651d','#d9534f','#7fb069','#8a4b1f'],ing:['1 cup lentils','Carrot, celery, onion','Vegetable stock','Cumin'],steps:['Soften vegetables 5 min.','Add lentils, stock and cumin.','Simmer 25 min until tender.']},
 {id:'r10',name:'Cottage Cheese & Fruit',cal:210,p:24,c:20,f:4,min:3,rating:4.4,reviews:'3k',tags:['High Protein','Quick','Vegetarian'],slot:'Snack',pal:['#f3efe6','#e0703c','#7fb069','#c0392b','#e8bb69'],ing:['3/4 cup cottage cheese','Peach or berries'],steps:['Spoon cheese into a bowl.','Top with fruit.']},
 {id:'r11',name:'Shrimp Cauliflower Rice',cal:360,p:34,c:16,f:17,min:15,rating:4.5,reviews:'4k',tags:['Low Carb','High Protein','Quick'],slot:'Dinner',pal:['#efe6d2','#e0703c','#f3efe6','#7fb069','#f0c24b'],ing:['150g shrimp','2 cups riced cauliflower','Garlic, lime','Chili flakes'],steps:['Cook shrimp 2–3 min per side until pink and opaque.','Sauté cauliflower rice 4 min.','Combine with garlic and lime.']},
 {id:'r12',name:'Peanut Butter Apple Slices',cal:230,p:6,c:28,f:12,min:3,rating:4.6,reviews:'7k',tags:['Quick','Vegetarian'],slot:'Snack',pal:['#efe3c4','#c0392b','#b5651d','#7fb069','#e8bb69'],ing:['1 apple','2 tbsp peanut butter'],steps:['Slice the apple.','Serve with peanut butter for dipping.']}
];
window.TIPS = [
 ['Balance your plate','Aim for protein, a fibre-rich carb and colourful veg at most meals — it keeps energy steady.'],
 ['Sip through the day','Keep a glass nearby. Small, regular sips are easier than catching up later.'],
 ['Prep once, eat twice','Cook a double batch of grains or protein and reuse it in tomorrow\'s bowl.'],
 ['Protein at breakfast','Yogurt, eggs or cottage cheese make mornings more filling.'],
 ['Eat the rainbow','Different colours bring different nutrients — add one new veg this week.']
];
window.CHALLENGES = [
 {id:'c1',name:'30 Day Healthy Eating Challenge',desc:'Log at least one balanced meal a day. Missed a day? Just carry on.',joined:'2.4M'},
 {id:'c2',name:'Hydration Week',desc:'Reach your water goal on 5 of 7 days.',joined:'860k'},
 {id:'c3',name:'Try 5 New Veggies',desc:'Add a vegetable you haven\'t eaten recently to your plan.',joined:'310k'}
];
window.BADGES = [
 {id:'first',name:'First Bite',desc:'Log your first meal',icon:'i-fork'},
 {id:'hydra',name:'Hydrated',desc:'Hit your daily water goal',icon:'i-drop'},
 {id:'protein',name:'Protein Pro',desc:'Reach your daily protein target',icon:'i-dumb'},
 {id:'clean',name:'Plan Complete',desc:'Check off every meal in a day',icon:'i-check'},
 {id:'goal',name:'Goal Setter',desc:'Set a personal goal',icon:'i-target'},
 {id:'team',name:'Team Player',desc:'Join a challenge',icon:'i-people'},
 {id:'chef',name:'Home Chef',desc:'Save 3 favourite recipes',icon:'i-chef'}
];
