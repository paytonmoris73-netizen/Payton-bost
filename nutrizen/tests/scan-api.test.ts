// Tests the AI photo-scan proxy's validation + output-clamping with a stubbed Gemini.
// Run: npx tsx nutrizen/tests/scan-api.test.ts
import assert from "node:assert";
const env = (globalThis as any).process.env;
const ONE_PX_PNG = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
let lastBody: any = null;
let nextReply = '{"name":"Greek Yogurt Bowl","cal":320,"p":28,"c":34,"f":8,"confidence":0.9,"notes":""}';
(globalThis as any).fetch = async (_u: string, init: any) => {
  lastBody = JSON.parse(init.body);
  return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: nextReply }] } }] }), { status: 200 });
};
const { POST } = await import("../api/scan.ts");
const call = (body: unknown, headers: Record<string, string> = {}) =>
  POST(new Request("https://x.test/api/scan", { method: "POST", body: typeof body === "string" ? body : JSON.stringify(body), headers: { "x-forwarded-for": String(Math.random()), ...headers } }));

delete env.GEMINI_API_KEY;
assert.equal((await call({ image: ONE_PX_PNG, mime: "image/png" })).status, 503);
env.GEMINI_API_KEY = "test";

assert.equal((await call("nope")).status, 400);
assert.equal((await call({ image: ONE_PX_PNG, mime: "image/gif" })).status, 400, "unsupported mime rejected");
assert.equal((await call({ mime: "image/png" })).status, 400, "missing image rejected");
assert.equal((await call({ image: "not-base64!!", mime: "image/png" })).status, 400, "non-base64 payload rejected");
assert.equal((await call({ image: ONE_PX_PNG, mime: "image/png" }, { origin: "https://evil.test" })).status, 403);

const ok = await call({ image: ONE_PX_PNG, mime: "image/png" });
assert.equal(ok.status, 200);
const j = await ok.json();
assert.equal(j.name, "Greek Yogurt Bowl");
assert.equal(j.cal, 320);
assert.equal(lastBody.generationConfig.responseMimeType, "application/json");

// data: URL form is accepted and normalised
const ok2 = await call({ image: `data:image/png;base64,${ONE_PX_PNG}`, mime: "image/png" }, { "x-forwarded-for": "dataurl" });
assert.equal(ok2.status, 200);

// out-of-range / garbage numeric fields from the model are clamped, not trusted verbatim
nextReply = '{"name":"Mystery Dish","cal":999999,"p":-5,"c":"NaN","f":50,"confidence":5,"notes":""}';
const clamped = await call({ image: ONE_PX_PNG, mime: "image/png" }, { "x-forwarded-for": "clamp-test" });
const jc = await clamped.json();
assert.equal(jc.cal, 2000, "calories clamped to the max plausible value");
assert.equal(jc.p, 0, "negative protein clamped to 0");
assert.equal(jc.c, 0, "non-numeric field falls back to 0, never passed through");
assert.equal(jc.confidence, 1, "confidence clamped to [0,1]");

// unclear / unidentifiable photo
nextReply = '{"name":"","cal":0,"p":0,"c":0,"f":0,"confidence":0,"notes":""}';
assert.equal((await call({ image: ONE_PX_PNG, mime: "image/png" }, { "x-forwarded-for": "empty-name" })).status, 502, "empty name treated as no answer");

// malformed JSON from the model is a clean 502, not a crash
nextReply = "not json at all";
assert.equal((await call({ image: ONE_PX_PNG, mime: "image/png" }, { "x-forwarded-for": "bad-json" })).status, 502);

const ip = "scan-rate-limit";
nextReply = '{"name":"X","cal":1,"p":1,"c":1,"f":1,"confidence":1,"notes":""}';
let last = 200;
for (let i = 0; i < 12; i++) last = (await call({ image: ONE_PX_PNG, mime: "image/png" }, { "x-forwarded-for": ip })).status;
assert.equal(last, 429);

console.log("scan api: all passed");
