import nodemailer from "nodemailer";

const smtpUrl = process.env.SMTP_URL;
const from = process.env.MAIL_FROM || "FocusDay <no-reply@localhost>";
const isProd = process.env.NODE_ENV === "production";

const transport = smtpUrl ? nodemailer.createTransport(smtpUrl) : null;
export const mailEnabled = Boolean(transport);

if (!transport && isProd) {
  console.warn("SMTP_URL is not set: password-reset emails cannot be sent.");
}

/**
 * Sends the password-reset email. Never throws: callers don't wait on it (so response timing can't
 * reveal whether an account exists), and failures are logged.
 */
export async function sendResetEmail(to: string, link: string): Promise<void> {
  const text = [
    "Someone asked to reset the password for your FocusDay account.",
    "",
    `Choose a new password here (the link works once and expires in 1 hour):`,
    link,
    "",
    "If this wasn't you, you can ignore this email — your password won't change.",
  ].join("\n");
  const html = `<p>Someone asked to reset the password for your FocusDay account.</p>
<p><a href="${link}">Choose a new password</a> (the link works once and expires in 1 hour).</p>
<p style="color:#666">If this wasn't you, you can ignore this email — your password won't change.</p>`;

  if (!transport) {
    // Development convenience only. Tokens must never end up in production logs.
    if (!isProd) console.log(`\n[dev] Password reset link for ${to}:\n${link}\n`);
    return;
  }
  try {
    await transport.sendMail({ from, to, subject: "Reset your FocusDay password", text, html });
  } catch (err) {
    console.error("Failed to send reset email:", err instanceof Error ? err.message : err);
  }
}
