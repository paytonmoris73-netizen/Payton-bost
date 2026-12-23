import { useEffect, type ReactNode } from "react";
import { LAST_UPDATED, LEGAL, MIN_AGE, missingFields } from "./config";

/** A value the operator must supply: shows it, or a highlighted placeholder if it's still missing. */
function Fill({ value, label }: { value: string; label: string }) {
  return value ? <>{value}</> : <mark className="ph">[{label}]</mark>;
}

const Operator = () => <Fill value={LEGAL.operator} label="Company name" />;
const Contact = () =>
  LEGAL.contactEmail ? (
    <a href={`mailto:${LEGAL.contactEmail}`}>{LEGAL.contactEmail}</a>
  ) : (
    <mark className="ph">[Contact email]</mark>
  );

function Summary({ children }: { children: ReactNode }) {
  return (
    <aside className="summary-box" aria-label="Short version">
      <strong>The short version</strong>
      <ul>{children}</ul>
    </aside>
  );
}

function Privacy() {
  return (
    <>
      <h1>Privacy Policy</h1>
      <p className="muted">Last updated {LAST_UPDATED}</p>

      <Summary>
        <li>We store your email, a scrambled (hashed) password, and your plans and streak so they sync across your devices.</li>
        <li>
          What you type to make a plan is sent to an AI service (Anthropic) that writes the plan. Please don't put
          passwords or sensitive details in it.
        </li>
        <li>We don't sell your data, show ads, or use advertising trackers.</li>
        <li>You can download or permanently delete everything yourself, any time, from Settings.</li>
      </Summary>

      <h2>1. Who we are</h2>
      <p>
        FocusDay (the "app") is run by <Operator /> ("we", "us"). If you have any question about this policy or your
        data, email <Contact />.
      </p>

      <h2>2. What we collect</h2>
      <ul>
        <li>
          <strong>Account details.</strong> Your email address; your password, which we keep only as a salted hash (we
          can't read it); when you created the account; and whether you've confirmed your email.
        </li>
        <li>
          <strong>What you write to make a plan.</strong> The brain-dump text, hours and energy level you enter. We send
          these to our AI provider to create your plan (see section 4). We don't keep the brain-dump text itself once the
          plan is made. We do keep the resulting plan: task titles, time estimates, first steps, any "I'm stuck" steps,
          parked items, the tip, and which tasks you've finished or skipped. Parked items and task titles can closely
          follow your own words.
        </li>
        <li>
          <strong>Your streak.</strong> The dates on which you finished at least one task.
        </li>
        <li>
          <strong>Reminder settings.</strong> Whether reminders are on, the time you chose, and your time zone.
        </li>
        <li>
          <strong>Usage counts.</strong> How many plans and "I'm stuck" requests you make each day, to apply daily limits.
        </li>
        <li>
          <strong>Subscription details.</strong> If you subscribe to Pro, we store your Stripe customer ID and
          subscription status. Your card details are entered with Stripe and never reach our servers.
        </li>
        <li>
          <strong>Cookies and local storage.</strong> One cookie ("fd_session") keeps you signed in for up to 30 days and
          is strictly necessary for the app to work. Your browser's local storage also holds a copy of today's plan, your
          streak dates and a couple of preferences so the app feels fast. We don't currently use analytics or advertising
          cookies or trackers. If that changes, we'll update this policy first.
        </li>
        <li>
          <strong>Technical data.</strong> Our hosting provider may record IP addresses and basic request information in
          standard server logs for security and reliability. We also briefly count sign-in attempts per IP address in
          memory to block abuse.
        </li>
      </ul>

      <h2>3. How we use it</h2>
      <ul>
        <li>To run the app: sign you in, build your plans, and sync them between your devices.</li>
        <li>To send emails you need (confirming your email, resetting your password) and, only if you turn them on, daily reminders.</li>
        <li>To apply free and Pro limits and to process payments.</li>
        <li>To keep the app secure and prevent abuse.</li>
      </ul>
      <p>
        If you're in the EEA or UK, our legal bases are: performing our contract with you (running your account), our
        legitimate interests in security and preventing abuse, your consent for optional reminders (you can withdraw it
        any time by turning them off), and legal obligations where they apply.
      </p>

      <h2>4. AI processing</h2>
      <p>
        When you make a plan, we send what you entered (brain-dump, hours and energy level) to Anthropic, which runs the AI
        model (Claude) that writes the plan. When you tap "I'm stuck", we send the task title and its first step. Anthropic
        handles this data under its own terms and privacy policy, which you can read at{" "}
        <a href="https://www.anthropic.com/legal/privacy" target="_blank" rel="noopener noreferrer">
          anthropic.com/legal/privacy
        </a>
        . Because your text goes to a third-party AI service, please don't enter anything you wouldn't want processed this
        way, such as passwords, financial account numbers or sensitive health details. AI output can be wrong, so check
        it before relying on it.
      </p>

      <h2>5. Who we share data with</h2>
      <p>We use these service providers to run FocusDay, and share only what each needs:</p>
      <ul>
        <li>Anthropic: AI plan generation (section 4).</li>
        <li>Stripe: payment processing and subscription management.</li>
        <li>
          <Fill value={LEGAL.emailProvider} label="Email provider" />: delivering our emails.
        </li>
        <li>
          <Fill value={LEGAL.hostingProvider} label="Hosting provider" />: hosting the app and its database.
        </li>
      </ul>
      <p>
        We don't sell your personal information or share it for advertising. We may disclose information if the law
        requires it, to protect people's safety or our rights, or as part of a sale or merger (in which case we'd tell
        you).
      </p>

      <h2>6. Email we send</h2>
      <p>
        We send account emails (confirming your address, password resets). If you opt in, we also send a daily reminder at
        the time you choose. Every reminder has an unsubscribe link, and you can switch reminders off in Settings. We
        don't send marketing emails.
      </p>

      <h2>7. How long we keep data</h2>
      <ul>
        <li>Account data and plans: until you delete your account.</li>
        <li>Sign-in sessions: up to 30 days. Password-reset links: 1 hour. Email-confirmation links: 24 hours.</li>
        <li>
          When you delete your account, we remove it from our database right away. Copies may remain in backups for a
          limited time before they're overwritten.
        </li>
        <li>Stripe keeps payment and invoice records as the law requires, under its own policies.</li>
      </ul>

      <h2>8. Your choices and rights</h2>
      <ul>
        <li>
          <strong>Download your data</strong> as a file, and <strong>delete your account</strong>, from Settings in the app.
          Deleting also cancels any active Pro subscription.
        </li>
        <li>
          <strong>Turn off reminders</strong> in Settings or with the unsubscribe link in any reminder.
        </li>
        <li>
          Depending on where you live (for example the EEA, UK or California), you may also have the right to access,
          correct, delete, restrict or object to our use of your data, to data portability, and to withdraw consent. Email{" "}
          <Contact /> and we'll help. You can also complain to your local data-protection authority.
        </li>
      </ul>

      <h2>9. Security</h2>
      <p>
        We protect your data with measures such as hashing passwords, using secure sign-in cookies, and encrypting traffic
        with HTTPS. No system is perfectly secure, so we can't guarantee absolute security.
      </p>

      <h2>10. International transfers</h2>
      <p>
        Our providers may process data in countries other than your own. Where the law requires it, we rely on appropriate
        safeguards for those transfers.
      </p>

      <h2>11. Children</h2>
      <p>
        FocusDay isn't meant for anyone under {MIN_AGE}. If you think a child has given us personal information, email{" "}
        <Contact /> and we'll delete it.
      </p>

      <h2>12. Changes to this policy</h2>
      <p>
        If we make a meaningful change, we'll update the date at the top and, where appropriate, tell you in the app or by
        email.
      </p>

      <h2>13. Contact</h2>
      <p>
        <Operator />, <Contact />
      </p>
    </>
  );
}

function Terms() {
  return (
    <>
      <h1>Terms of Service</h1>
      <p className="muted">Last updated {LAST_UPDATED}</p>

      <Summary>
        <li>FocusDay is a planning tool. It isn't medical advice or treatment.</li>
        <li>AI-made plans can be wrong, so use your own judgment.</li>
        <li>There's a free plan and a paid Pro plan. Pro renews until you cancel, and you can cancel any time.</li>
        <li>Be decent: no abuse or misuse. You can delete your account whenever you like.</li>
      </Summary>

      <h2>1. Agreement</h2>
      <p>
        These terms are an agreement between you and <Operator /> ("we", "us") about your use of FocusDay. By creating an
        account or using the app, you agree to them and to our <a href="/privacy">Privacy Policy</a>. If you don't agree,
        please don't use FocusDay.
      </p>

      <h2>2. Who can use it</h2>
      <p>
        You must be at least {MIN_AGE} years old (or the minimum age in your country, if higher) and able to enter into a
        binding agreement.
      </p>

      <h2>3. Your account</h2>
      <p>
        Give us a real email address you control, keep your password private, and tell us if you think someone else has got
        into your account. You're responsible for what happens under your account. You can delete it at any time in
        Settings.
      </p>

      <h2>4. What FocusDay is, and isn't</h2>
      <p>
        FocusDay helps you organize tasks into a daily plan. It is <strong>not</strong> a medical product, and it doesn't
        diagnose, treat or manage ADHD or any other condition. It isn't a substitute for professional advice. Plans and
        suggestions are generated by AI, and they may be incomplete, inaccurate or unsuitable for you. Don't rely on
        FocusDay for medication schedules, medical decisions, legal deadlines, or anything where a missed or wrong item
        could cause harm. You decide what to do with any plan.
      </p>

      <h2>5. Free and Pro plans</h2>
      <p>
        The free plan has daily limits on how many AI plans and "I'm stuck" requests you can make. Pro raises those limits.
        Current limits are shown in the app and on our website, and we may change them with reasonable notice.
      </p>

      <h2>6. Payments and cancellation</h2>
      <ul>
        <li>
          Pro is a recurring subscription, billed in advance at the price and interval shown at checkout. Payments are
          handled by Stripe.
        </li>
        <li>It renews automatically until you cancel.</li>
        <li>
          Cancel any time from <strong>Billing</strong> in the app. You'll keep Pro until the end of the period you've
          already paid for, and we won't charge you again.
        </li>
        <li>
          Unless the law requires otherwise, payments are non-refundable, and we don't refund partial periods. If you think
          you were charged by mistake, email <Contact />.
        </li>
        <li>If we change the price, we'll tell you before it applies to you, and you can cancel before then.</li>
        <li>Prices may not include taxes, which are added at checkout where they apply.</li>
        <li>If you delete your account, we cancel your subscription immediately.</li>
      </ul>

      <h2>7. Acceptable use</h2>
      <p>Please don't:</p>
      <ul>
        <li>break the law, or use FocusDay to harm or harass anyone;</li>
        <li>try to get around limits, or use bots or scripts to make automated requests;</li>
        <li>probe, overload or attack the service, or try to access other people's accounts or data;</li>
        <li>resell or share your account.</li>
      </ul>
      <p>We may suspend or close accounts that break these rules, and we'll try to tell you why when we can.</p>

      <h2>8. Your content</h2>
      <p>
        What you write belongs to you. You give us permission to process it, including by sending it to our AI and other
        service providers as described in the Privacy Policy, solely to provide FocusDay to you. Please don't enter anything
        you don't have the right to use, or sensitive information you wouldn't want processed this way.
      </p>

      <h2>9. Our service and changes</h2>
      <p>
        We work to keep FocusDay available and useful, but we provide it "as is". It may sometimes be unavailable or contain
        errors, and we may change, add or remove features. We'll give reasonable notice of changes that materially affect
        paid plans.
      </p>

      <h2>10. Disclaimers and limits on liability</h2>
      <p>
        To the fullest extent the law allows, we disclaim all warranties not expressly stated here, and we aren't liable
        for indirect, incidental or consequential losses, or for lost data, profits or opportunities. Our total liability
        for any claim about FocusDay is limited to the greater of the amount you paid us in the 12 months before the claim
        or USD 50. Nothing in these terms limits liability that can't legally be limited, or your legal rights as a
        consumer.
      </p>

      <h2>11. Ending your use</h2>
      <p>
        You can stop using FocusDay and delete your account at any time. We may suspend or end your access if you break
        these terms or if we have to stop offering the service. Sections that by their nature should continue (like
        liability limits) will continue after your account ends.
      </p>

      <h2>12. Governing law</h2>
      <p>
        These terms are governed by the laws of <Fill value={LEGAL.governingLaw} label="Governing law" />, without regard
        to conflict-of-law rules. If you're a consumer, you keep any mandatory protections of the country where you live.
      </p>

      <h2>13. Changes to these terms</h2>
      <p>
        We may update these terms. If a change is meaningful, we'll update the date above and tell you in the app or by
        email. If you keep using FocusDay after a change takes effect, you accept the new terms.
      </p>

      <h2>14. Contact</h2>
      <p>
        <Operator />, <Contact />
      </p>
    </>
  );
}

export default function LegalPage({ kind }: { kind: "privacy" | "terms" }) {
  useEffect(() => {
    document.title = `${kind === "privacy" ? "Privacy Policy" : "Terms of Service"} — FocusDay`;
  }, [kind]);

  return (
    <main className="app legal">
      <nav className="legal-nav" aria-label="Legal">
        <a href="/">← Back to FocusDay</a>
        <span>
          <a href="/privacy" aria-current={kind === "privacy" ? "page" : undefined}>
            Privacy
          </a>
          {" · "}
          <a href="/terms" aria-current={kind === "terms" ? "page" : undefined}>
            Terms
          </a>
        </span>
      </nav>

      {missingFields.length > 0 && (
        <div className="draft-banner" role="alert">
          <strong>Draft: not ready to publish.</strong> The operator still needs to fill in: {missingFields.join(", ")}.
          These documents also need review by a qualified lawyer before launch.
        </div>
      )}

      <article className="card legal-doc">{kind === "privacy" ? <Privacy /> : <Terms />}</article>
    </main>
  );
}
