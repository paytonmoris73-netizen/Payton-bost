import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useStore } from "../store";
import { Icon } from "../components/Icon";
import { notify } from "../components/Toast";
import { PLANS, PREMIUM_FEATURES, isPremium } from "../premium";

export default function Premium() {
  const nav = useNavigate();
  const subscription = useStore((s) => s.subscription);
  const subscribeplan = useStore((s) => s.subscribeplan);
  const cancelPlan = useStore((s) => s.cancelPlan);
  const [plan, setPlan] = useState<"monthly" | "yearly">("yearly");
  const premium = isPremium(subscription);

  return (
    <div className="flex flex-col gap-5 px-4 pb-10 pt-6">
      <button className="flex w-fit items-center gap-1.5 text-sm font-semibold text-ink-soft" onClick={() => nav(-1)}>
        <Icon name="arrow-left" size={16} /> Back
      </button>

      <div className="flex flex-col items-center gap-2 py-4 text-center">
        <span className="grid h-14 w-14 place-items-center rounded-full bg-gold-soft text-gold">
          <Icon name="crown" size={26} />
        </span>
        <h1 className="font-display text-2xl font-bold text-ink">{premium ? "You're on Premium" : "Go Premium"}</h1>
        <p className="max-w-xs text-sm text-ink-soft">Study smarter with your personal AI tutor.</p>
      </div>

      {premium ? (
        <div className="card p-4 text-center">
          <p className="text-sm text-ink-soft">
            Plan: <span className="font-semibold text-ink">{subscription.plan}</span>
            {subscription.renewsAt && <> · renews {new Date(subscription.renewsAt).toLocaleDateString()}</>}
          </p>
          <button className="btn-secondary mt-3" onClick={() => { cancelPlan(); notify("Subscription canceled.", "info"); }}>
            Cancel subscription
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3">
            <button onClick={() => setPlan("monthly")} className={`card p-4 text-left ${plan === "monthly" ? "border-accent" : ""}`}>
              <p className="text-xs font-bold uppercase text-ink-faint">Monthly</p>
              <p className="font-display text-xl font-bold text-ink">${PLANS.monthly.price}<span className="text-sm font-normal text-ink-faint">/mo</span></p>
            </button>
            <button onClick={() => setPlan("yearly")} className={`card p-4 text-left ${plan === "yearly" ? "border-accent" : ""}`}>
              <p className="text-xs font-bold uppercase text-ink-faint">Yearly</p>
              <p className="font-display text-xl font-bold text-ink">${PLANS.yearly.price}<span className="text-sm font-normal text-ink-faint">/yr</span></p>
              <span className="badge-gold mt-1">{PLANS.yearly.savings}</span>
            </button>
          </div>

          <div className="card p-4">
            {PREMIUM_FEATURES.map((f) => (
              <div key={f} className="flex items-center gap-2 py-1.5 text-sm text-ink">
                <Icon name="check" size={15} className="text-green" /> {f}
              </div>
            ))}
          </div>

          <button
            className="btn-primary py-4 text-base"
            onClick={() => {
              subscribeplan(plan);
              notify("Welcome to Premium! (simulated — no real payment was processed)", "success");
              nav(-1);
            }}
          >
            Start {plan === "monthly" ? "monthly" : "yearly"} plan
          </button>
          <p className="text-center text-[11px] text-ink-faint">
            Simulated checkout — no payment provider is connected and no money moves. This just unlocks Premium features on this device.
          </p>
        </>
      )}
    </div>
  );
}
