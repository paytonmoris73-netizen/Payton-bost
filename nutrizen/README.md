# NutriZen

Dark-glass nutrition tracker: daily calorie/macro ring, meal planner, recipes, progress chart, goals, rewards (XP + badges + streaks), challenges, a chat assistant, AI food-photo scanning, barcode lookup, a TDEE-based goal calculator, auto-fill meal planning, progress photos and data export/import.

Static app, no build step:

```bash
cd nutrizen && python3 -m http.server 8123   # open http://localhost:8123
```

Data is stored in the browser (localStorage) — nothing leaves your device unless you tap Export.

## Food logging

- **AI photo scan:** take or upload a food photo, tap "Analyze with AI" and a vision model (`api/scan.ts`, server-side only) estimates the dish name, calories and macros, with a confidence score and a note on anything uncertain. You still review and edit the fields before logging — it's a starting point, not an auto-log. Needs the same optional Vercel + `GEMINI_API_KEY` setup as the chat assistant; without it (or if the call fails) you get a plain manual-entry form, same as before.
- **Barcode scanning:** on a browser with native `BarcodeDetector` support (Chrome/Edge on Android or desktop), scan a packaged food's barcode and NutriZen looks it up in [Open Food Facts](https://world.openfoodfacts.org) (a free, public database — no key needed) and prefills a per-100g nutrition form for you to adjust to your actual portion. On browsers without `BarcodeDetector` (e.g. Safari) the UI says so and points you at manual entry instead of pretending to support it.
- **Manual entry, recipes and the rule-based assistant** work exactly as before.

## Goals

- **TDEE/macro calculator:** enter age, sex, height, weight and activity level and NutriZen computes a calorie and protein target using the Mifflin-St Jeor formula plus a safe pace cap (±2 lb/week). It's labelled as a population-average estimate, not a measurement of you, and you can always override it by hand.
- **Streaks:** a flame counter on the home screen tracks consecutive days with at least one logged meal.
- **XP rewards:** every XP gain (logging a meal, water, a scanned photo, unlocking a badge) launches a floating "+N XP" pop from wherever you tapped, pulses the XP bar, and plays a level-up beat when you cross a threshold — all CSS, respects `prefers-reduced-motion`.
- **Auto-fill week:** fills any empty meal slots in the current week from the recipe library, biased toward each slot's share of your calorie goal, without touching meals you've already planned.
- **Repeat yesterday:** copies the previous day's meals onto the day you're viewing.
- **Progress photos:** an optional photo log next to your weight chart, stored only on this device like everything else.

## Data portability (no account needed)

Export your whole NutriZen state as a JSON file, or import one back in, from Progress → Goals. There's no login and no server-side account — this is how you move your data between devices or keep a backup.

## Assistant

- **Built-in mode (default, works offline):** a rule-based engine (`assistant.js`) over the app's own recipes and nutrition notes. It is *not* a language model. It can suggest meals (by slot / high-protein / low-carb / quick / vegetarian), match recipes to ingredients you have, suggest substitutions, explain nutrition basics, summarise your day, add a recipe to today's plan and log water.
- **Online mode (optional):** deploy `nutrizen/` to Vercel and set `GEMINI_API_KEY` (server-side only, never in the browser). `api/chat.ts` validates input, drops client system prompts, rate-limits, and enforces safety rules in its system prompt. `api/scan.ts` (photo scanning) uses the same key and the same same-origin + rate-limit protections, and strictly clamps/validates every number the model returns before it reaches the client. If either endpoint is missing or fails, the app falls back to its offline behaviour automatically.
- **Safety:** requests about skipping meals, fasting, very low calories, losing >2 lb/week, "earning" food, or medical conditions/allergies are answered locally with supportive, non-medical guidance and are never sent to the online model. The same ±2 lb/week cap applies to the TDEE calculator.

## Tests

```bash
node nutrizen/tests/assistant.test.cjs       # assistant logic (16)
node nutrizen/tests/calc.test.cjs            # TDEE/macro calculator, units, streaks (6)
npx tsx nutrizen/tests/chat-api.test.ts      # chat proxy validation/safety plumbing
npx tsx nutrizen/tests/scan-api.test.ts      # photo-scan proxy validation + output clamping
node nutrizen/tests/e2e.cjs                  # browser flows (35), needs Playwright
node nutrizen/tests/e2e-features.cjs         # AI scan, barcode gating, TDEE, streaks, auto-fill, photos, export/import, XP animation (12)
node nutrizen/tests/perf.cjs                 # scroll/click latency at 4x CPU throttle (needs the app served on :8123)
```

Not implemented yet: a shared community feed and accounts/sync — challenges and data stay local to this device by design (see Data portability above). The UI says so rather than faking them.
