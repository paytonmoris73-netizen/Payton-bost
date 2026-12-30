/**
 * Test tool: sets an account's plan in the LOCAL emulators, standing in for the server that would
 * verify a real purchase. It cannot touch a real project.
 *
 *   node scripts/emulator-plan.mjs you@example.com active|cancelled|grace|expired|free
 */
const PROJECT = 'demo-dayflow';
const admin = { Authorization: 'Bearer owner', 'Content-Type': 'application/json' };
const DAY = 86_400_000;

export async function setPlan(email, state) {
  const found = await fetch(`http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/projects/${PROJECT}/accounts:query`, { method: 'POST', headers: admin, body: '{}' });
  const uid = (await found.json()).userInfo?.find((u) => u.email === email.toLowerCase())?.localId;
  if (!uid) throw new Error(`No emulator account for ${email}`);
  const url = `http://127.0.0.1:8080/v1/projects/${PROJECT}/databases/(default)/documents/entitlements/${uid}`;
  if (state === 'free') return void (await fetch(url, { method: 'DELETE', headers: admin }));
  const now = Date.now();
  const at = { active: [now + 30 * DAY, null, true], cancelled: [now + 30 * DAY, null, false], grace: [now - DAY, now + 5 * DAY, true], expired: [now - DAY, null, false] }[state];
  if (!at) throw new Error(`Unknown state: ${state}`);
  const [expiresAt, graceUntil, willRenew] = at;
  const fields = {
    plan: { stringValue: 'plus' }, period: { stringValue: 'annual' }, store: { stringValue: 'manual' },
    expiresAt: { integerValue: String(expiresAt) }, willRenew: { booleanValue: willRenew },
    graceUntil: graceUntil ? { integerValue: String(graceUntil) } : { nullValue: null },
  };
  const res = await fetch(url, { method: 'PATCH', headers: admin, body: JSON.stringify({ fields }) });
  if (!res.ok) throw new Error(await res.text());
}

const [email, state] = process.argv.slice(2);
if (process.argv[1]?.endsWith('emulator-plan.mjs') && email) await setPlan(email, state ?? 'active');
