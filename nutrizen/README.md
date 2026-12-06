# NutriZen

Dark-glass nutrition tracker: daily calorie/macro ring, meal planner, recipes, progress chart, goals, rewards (XP + badges), challenges and a chat assistant.

Static app, no build step:

```bash
cd nutrizen && python3 -m http.server 8123   # open http://localhost:8123
```

Data is stored in the browser (localStorage).

## Assistant

- **Built-in mode (default, works offline):** a rule-based engine (`assistant.js`) over the app's own recipes and nutrition notes. It is *not* a language model. It can suggest meals (by slot / high-protein / low-carb / quick / vegetarian), match recipes to ingredients you have, suggest substitutions, explain nutrition basics, summarise your day, add a recipe to today's plan and log water.
- **Online mode (optional):** deploy `nutrizen/` to Vercel and set `GEMINI_API_KEY` (server-side only, never in the browser). `api/chat.ts` validates input, drops client system prompts, rate-limits, and enforces safety rules in its system prompt. If the endpoint is missing or fails, the app falls back to built-in mode automatically.
- **Safety:** requests about skipping meals, fasting, very low calories, losing >2 lb/week, "earning" food, or medical conditions/allergies are answered locally with supportive, non-medical guidance and are never sent to the online model.

## Tests

```bash
node nutrizen/tests/assistant.test.cjs      # assistant logic (16)
npx tsx nutrizen/tests/chat-api.test.ts     # proxy validation/safety plumbing
node nutrizen/tests/e2e.cjs                 # browser flows (35), needs Playwright
node nutrizen/tests/perf.cjs                # scroll/click latency at 4x CPU throttle (needs the app served on :8123)
```

Not implemented yet: food-photo recognition, barcode scanning, a shared community feed, accounts/sync. The UI says so rather than faking them.
