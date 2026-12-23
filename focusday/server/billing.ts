import Stripe from "stripe";
import { db, type User } from "./db.js";

const key = process.env.STRIPE_SECRET_KEY;
const priceId = process.env.STRIPE_PRICE_ID;
export const stripe = key ? new Stripe(key) : null;
export const billingEnabled = Boolean(stripe && priceId);
export const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET || "";
export const appUrl = (process.env.APP_URL || "http://localhost:5174").replace(/\/$/, "");

let priceLabel: string | null | undefined;
/** Human-readable price from Stripe (so the UI never hard-codes it), cached. */
export async function getPriceLabel(): Promise<string | null> {
  if (!stripe || !priceId) return null;
  if (priceLabel !== undefined) return priceLabel;
  try {
    const p = await stripe.prices.retrieve(priceId);
    if (p.unit_amount == null) return (priceLabel = null);
    const amount = new Intl.NumberFormat("en-US", { style: "currency", currency: p.currency.toUpperCase() }).format(
      p.unit_amount / 100,
    );
    return (priceLabel = p.recurring ? `${amount}/${p.recurring.interval}` : amount);
  } catch (err) {
    console.error("Could not load Stripe price:", err instanceof Error ? err.message : err);
    return null; // don't cache failures
  }
}

async function ensureCustomer(user: User): Promise<string> {
  if (user.stripe_customer_id) return user.stripe_customer_id;
  const customer = await stripe!.customers.create({ email: user.email, metadata: { userId: String(user.id) } });
  db.prepare("UPDATE users SET stripe_customer_id = ? WHERE id = ?").run(customer.id, user.id);
  return customer.id;
}

export async function createCheckoutUrl(user: User): Promise<string> {
  const customer = await ensureCustomer(user);
  const session = await stripe!.checkout.sessions.create({
    mode: "subscription",
    customer,
    line_items: [{ price: priceId!, quantity: 1 }],
    success_url: `${appUrl}/?upgraded=1`,
    cancel_url: `${appUrl}/`,
    allow_promotion_codes: true,
  });
  if (!session.url) throw new Error("Stripe returned no checkout URL.");
  return session.url;
}

export async function createPortalUrl(user: User): Promise<string> {
  const customer = await ensureCustomer(user);
  const session = await stripe!.billingPortal.sessions.create({ customer, return_url: `${appUrl}/` });
  return session.url;
}

/** Stripe is the source of truth: the webhook mirrors subscription status onto the user. */
export function handleStripeEvent(event: Stripe.Event) {
  switch (event.type) {
    case "customer.subscription.created":
    case "customer.subscription.updated":
    case "customer.subscription.deleted": {
      const sub = event.data.object as Stripe.Subscription;
      const customerId = typeof sub.customer === "string" ? sub.customer : sub.customer.id;
      db.prepare("UPDATE users SET sub_status = ? WHERE stripe_customer_id = ?").run(sub.status, customerId);
      break;
    }
    default:
      break;
  }
}
