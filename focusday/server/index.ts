import "dotenv/config";
import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { makePlan, unstick } from "./planner.js";
import type { Energy, PlanRequest, UnstickRequest } from "../shared/types.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 8788;

const app = express();
app.use(express.json({ limit: "100kb" }));

app.get("/api/config", (_req, res) => {
  res.json({ demo: !process.env.ANTHROPIC_API_KEY });
});

app.post("/api/plan", async (req, res) => {
  const body = req.body as Partial<PlanRequest>;
  const dump = typeof body.dump === "string" ? body.dump.trim().slice(0, 6000) : "";
  const hours = Math.min(12, Math.max(1, Number(body.hours) || 4));
  const energy: Energy = body.energy === "low" || body.energy === "high" ? body.energy : "ok";
  if (!dump) {
    res.status(400).json({ error: "Write down what's on your mind first." });
    return;
  }
  try {
    res.json(await makePlan({ dump, hours, energy }));
  } catch (err) {
    console.error(err);
    res.status(502).json({ error: "Couldn't build your plan. Please try again." });
  }
});

app.post("/api/unstick", async (req, res) => {
  const body = req.body as Partial<UnstickRequest>;
  const title = typeof body.title === "string" ? body.title.slice(0, 200) : "";
  const firstStep = typeof body.firstStep === "string" ? body.firstStep.slice(0, 300) : "";
  if (!title) {
    res.status(400).json({ error: "title is required." });
    return;
  }
  try {
    res.json({ steps: await unstick({ title, firstStep }) });
  } catch (err) {
    console.error(err);
    res.status(502).json({ error: "Couldn't break that down. Try again." });
  }
});

if (process.env.NODE_ENV === "production") {
  const clientDist = path.join(__dirname, "..", "dist", "client");
  app.use(express.static(clientDist));
  app.get("*", (_req, res) => res.sendFile(path.join(clientDist, "index.html")));
}

app.listen(PORT, () => console.log(`FocusDay listening on http://localhost:${PORT}`));
