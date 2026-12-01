# NutriZen

Dark-glass nutrition tracker: daily calorie/macro ring, meal planner, recipes, progress chart, goals, rewards (XP + badges) and challenges.

Static app, no build step:

```bash
cd nutrizen && python3 -m http.server 8123   # open http://localhost:8123
```

Data is stored in the browser (localStorage). Food-photo recognition, barcode scanning and a shared community feed are **not implemented yet**; the UI says so rather than faking it.
