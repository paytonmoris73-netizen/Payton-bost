import type { Me } from "../api";

interface Props {
  me: Me;
  onStart: () => void;
  onSignIn: () => void;
  /** Shown at the top, e.g. confirming an account was deleted. */
  notice?: string | null;
}

const STEPS = [
  {
    title: "Dump it all out",
    body: "Type everything swirling in your head. No order, no filtering, no “organizing it first”.",
  },
  {
    title: "Get a plan that fits",
    body: "Tell it your hours and your energy. FocusDay picks what fits today and parks the rest, guilt-free.",
  },
  {
    title: "Do one thing at a time",
    body: "Each task starts with a tiny first step and a timer. Stuck? One tap breaks it into smaller pieces.",
  },
];

const FEATURES = [
  {
    icon: "⏱️",
    title: "Honest time estimates",
    body: "Most of us guess too low. FocusDay pads estimates and never fills more than about 70% of your time.",
  },
  {
    icon: "🔋",
    title: "Plans that match your energy",
    body: "Low-energy day? You get fewer, gentler tasks. High-energy? It puts the hard thing first.",
  },
  {
    icon: "👣",
    title: "A tiny first step",
    body: "“Open the email”, not “deal with email”. Starting is the hard part, so it makes starting cheap.",
  },
  {
    icon: "🧩",
    title: "An “I'm stuck” button",
    body: "Freeze on a task and tap once to get 3 to 5 micro-steps, each doable in minutes.",
  },
  {
    icon: "🅿️",
    title: "Nothing gets dropped",
    body: "What doesn't fit today goes to a Parked list. It's safe there, and it isn't a failure.",
  },
  {
    icon: "🔥",
    title: "A streak without the shame",
    body: "Finish one thing and the day counts. Miss a day and tomorrow is simply a fresh start.",
  },
];

const FAQ = [
  {
    q: "Is this medical advice or a treatment for ADHD?",
    a: "No. FocusDay is a planning tool. It isn't a medical product and doesn't diagnose or treat anything. If you're struggling, a doctor or therapist can help in ways an app can't.",
  },
  {
    q: "How does it build my plan?",
    a: "Your brain-dump, hours and energy level are sent to an AI model (Claude, by Anthropic) that writes the plan. Your plan is saved to your account so it syncs between your devices.",
  },
  {
    q: "What happens if I miss a day?",
    a: "Nothing bad. Each day starts with a fresh plan, and your streak counts any day you finished at least one task.",
  },
  {
    q: "Can I cancel Pro anytime?",
    a: "Yes. You manage or cancel your subscription yourself from the Billing link inside the app.",
  },
  {
    q: "Do I need a credit card to start?",
    a: "No. The free plan needs just an email address.",
  },
];

export default function Landing({ me, onStart, onSignIn, notice }: Props) {
  const tiers = me.tiers;
  // Known price from Stripe; if payments are on but the price couldn't be fetched, say where to see it.
  const proPrice = me.billing.enabled ? me.billing.price : null;
  const proPriceText = proPrice ?? (me.billing.enabled ? "Price shown at checkout" : "Coming soon");

  return (
    <div className="landing">
      {notice && (
        <p className="notice" role="status">
          {notice}
        </p>
      )}
      <nav className="lnav" aria-label="Main">
        <a className="lbrand" href="/" aria-label="FocusDay home">
          <span className="logo sm" aria-hidden="true" />
          <span>
            Focus<b>Day</b>
          </span>
        </a>
        <button className="link inline" onClick={onSignIn}>
          Sign in
        </button>
      </nav>

      <header className="hero2">
        <div className="hero2-copy">
          <p className="eyebrow">A daily planner for brains that fight planning</p>
          <h1>
            Turn the chaos in your head into a day you can <span className="grad">actually finish</span>.
          </h1>
          <p className="lead">
            Dump everything you need to do. FocusDay turns it into a realistic plan with honest time estimates, a tiny
            first step for each task, and no guilt about what doesn't fit.
          </p>
          <div className="cta-row">
            <button className="primary big cta" onClick={onStart}>
              Start free
            </button>
            <a className="ghost-link" href="#how">
              See how it works ↓
            </a>
          </div>
          <p className="muted small">Free to start · No credit card · Just an email</p>
        </div>

        <figure className="mock" aria-label="Example of a FocusDay plan">
          <figcaption className="mock-label">Example</figcaption>
          <div className="mock-dump" aria-hidden="true">
            <span className="label">Your brain-dump</span>
            <p>call dentist · reply to Sam · laundry · slides for Thursday · buy gift · renew passport · …</p>
          </div>
          <div className="mock-arrow" aria-hidden="true">
            ↓
          </div>
          <div className="mock-plan">
            <p className="mock-sum">4 tasks that fit your 3 hours, with room to breathe.</p>
            <ul>
              <li className="next">
                <span className="up-next">Up next</span>
                <strong>Reply to Sam about the trip</strong>
                <span className="muted small">10 min · Start by opening the thread</span>
              </li>
              <li>
                <strong>Call the dentist</strong>
                <span className="muted small">15 min</span>
              </li>
              <li>
                <strong>Draft the Thursday slides</strong>
                <span className="muted small">45 min</span>
              </li>
            </ul>
            <p className="muted small mock-parked">🅿️ Parked for later: laundry, buy gift, renew passport</p>
          </div>
        </figure>
      </header>

      <section id="how" className="lsec" aria-labelledby="how-h">
        <h2 id="how-h">How it works</h2>
        <ol className="steps3">
          {STEPS.map((s, i) => (
            <li key={s.title}>
              <span className="num" aria-hidden="true">
                {i + 1}
              </span>
              <h3>{s.title}</h3>
              <p className="muted">{s.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="lsec" aria-labelledby="why-h">
        <h2 id="why-h">Built around how focus actually breaks down</h2>
        <ul className="feat-grid">
          {FEATURES.map((f) => (
            <li key={f.title} className="card feat">
              <span className="feat-icon" aria-hidden="true">
                {f.icon}
              </span>
              <h3>{f.title}</h3>
              <p className="muted">{f.body}</p>
            </li>
          ))}
        </ul>
      </section>

      <section id="pricing" className="lsec" aria-labelledby="price-h">
        <h2 id="price-h">Simple pricing</h2>
        <div className="price-grid">
          <div className="card plan">
            <h3>Free</h3>
            <p className="price">
              $0 <span className="muted small">forever</span>
            </p>
            <ul className="perks">
              <li>
                {tiers?.free.plan ?? 1} AI plan per day
              </li>
              <li>{tiers?.free.unstick ?? 3} “I'm stuck” helps per day</li>
              <li>Focus timer and streaks</li>
              <li>Syncs across your devices</li>
            </ul>
            <button className="big" onClick={onStart}>
              Start free
            </button>
          </div>
          <div className="card plan pro">
            <span className="badge">FocusDay Pro</span>
            <h3>Pro</h3>
            <p className={`price ${proPrice ? "" : "soft"}`}>{proPriceText}</p>
            <ul className="perks">
              <li>Up to {tiers?.pro.plan ?? 20} AI plans per day</li>
              <li>Up to {tiers?.pro.unstick ?? 100} “I'm stuck” helps per day</li>
              <li>Everything in Free</li>
              <li>Cancel anytime</li>
            </ul>
            <button className="primary big" onClick={onStart}>
              {me.billing.enabled ? "Start free, upgrade anytime" : "Start free"}
            </button>
          </div>
        </div>
      </section>

      <section className="lsec faq" aria-labelledby="faq-h">
        <h2 id="faq-h">Questions</h2>
        {FAQ.map((f) => (
          <details key={f.q} className="card">
            <summary>{f.q}</summary>
            <p className="muted">{f.a}</p>
          </details>
        ))}
      </section>

      <section className="lsec final" aria-labelledby="final-h">
        <h2 id="final-h">Your next hour can feel lighter.</h2>
        <p className="muted">Empty your head into FocusDay and see a plan you can actually follow.</p>
        <button className="primary big cta" onClick={onStart}>
          Start free
        </button>
      </section>

      <footer className="lfoot">
        <span className="muted small">© {new Date().getFullYear()} FocusDay</span>
        <span className="muted small">
          <a href="/privacy">Privacy</a> · <a href="/terms">Terms</a> · A planning tool, not medical advice.
        </span>
      </footer>
    </div>
  );
}
