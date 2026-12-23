import nodemailer from "nodemailer";

const smtpUrl = process.env.SMTP_URL;
const from = process.env.MAIL_FROM || "FocusDay <no-reply@localhost>";
const isProd = process.env.NODE_ENV === "production";

const transport = smtpUrl ? nodemailer.createTransport(smtpUrl) : null;
export const mailEnabled = Boolean(transport);

/**
 * Whether unverified accounts are blocked from AI features and checkout. Defaults to on only when
 * email can actually be delivered (otherwise nobody could ever verify). Override with
 * REQUIRE_EMAIL_VERIFICATION=1 or =0.
 */
const override = process.env.REQUIRE_EMAIL_VERIFICATION;
export const verificationRequired = override === undefined || override === "" ? mailEnabled : /^(1|true|yes)$/i.test(override);

if (!transport && isProd) {
  console.warn("SMTP_URL is not set: password-reset and verification emails cannot be sent.");
}

interface Message {
  to: string;
  subject: string;
  /** Lines of plain text that come before the link. */
  intro: string;
  linkLabel: string;
  link: string;
  outro: string;
  devLabel: string;
  /** Adds an unsubscribe footer and the List-Unsubscribe header (for non-essential mail). */
  unsubscribe?: string;
}

/**
 * Sends a transactional email. Never throws: callers don't wait on it (so response timing can't
 * reveal whether an account exists), and failures are logged.
 */
async function deliver(m: Message): Promise<void> {
  const text = [
    m.intro,
    "",
    `${m.linkLabel}:`,
    m.link,
    "",
    m.outro,
    ...(m.unsubscribe ? ["", `Don't want these emails? Unsubscribe: ${m.unsubscribe}`] : []),
  ].join("\n");
  const html = `<p>${m.intro}</p>
<p><a href="${m.link}">${m.linkLabel}</a></p>
<p style="color:#666">${m.outro}</p>${
    m.unsubscribe ? `\n<p style="color:#888;font-size:12px">Don't want these emails? <a href="${m.unsubscribe}">Unsubscribe</a></p>` : ""
  }`;

  if (!transport) {
    // Development convenience only. Tokens must never end up in production logs.
    if (!isProd) console.log(`\n[dev] ${m.devLabel} for ${m.to}:\n${m.link}\n`);
    return;
  }
  try {
    await transport.sendMail({
      from,
      to: m.to,
      subject: m.subject,
      text,
      html,
      ...(m.unsubscribe ? { list: { unsubscribe: m.unsubscribe } } : {}),
    });
  } catch (err) {
    console.error(`Failed to send "${m.subject}":`, err instanceof Error ? err.message : err);
  }
}

export const sendResetEmail = (to: string, link: string) =>
  deliver({
    to,
    link,
    subject: "Reset your FocusDay password",
    intro: "Someone asked to reset the password for your FocusDay account.",
    linkLabel: "Choose a new password (works once, expires in 1 hour)",
    outro: "If this wasn't you, you can ignore this email — your password won't change.",
    devLabel: "Password reset link",
  });

export const sendVerificationEmail = (to: string, link: string) =>
  deliver({
    to,
    link,
    subject: "Confirm your email for FocusDay",
    intro: "Welcome to FocusDay! Please confirm this is your email address.",
    linkLabel: "Confirm my email (expires in 24 hours)",
    outro: "If you didn't create a FocusDay account, you can ignore this email.",
    devLabel: "Email verification link",
  });

export const sendReminderEmail = (to: string, link: string, unsubscribe: string, streak: number) =>
  deliver({
    to,
    link,
    unsubscribe,
    subject: "Ready to plan your day?",
    intro:
      "Good morning! Take two minutes to empty your head into FocusDay and get a plan you can actually finish." +
      (streak > 0 ? ` You're on a ${streak}-day streak, so let's keep it going.` : ""),
    linkLabel: "Plan my day",
    outro: "You're getting this because you turned on daily reminders. You can change the time or turn them off in the app.",
    devLabel: "Daily reminder",
  });
