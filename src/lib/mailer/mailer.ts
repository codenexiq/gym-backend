import nodemailer, { type Transporter } from 'nodemailer';
import { env } from '../../config/env/index.js';
import { logger } from '../logger/index.js';

export type Mail = { to: string; subject: string; text: string; html: string };

/** Emails "sent" while testing without a mail server, newest last. */
export const testOutbox: Mail[] = [];

/** True when the server can deliver real email. */
export const mailEnabled = Boolean(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS);

let transporter: Transporter | null = null;
function getTransporter(): Transporter {
  transporter ??= nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_SECURE,
    auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
    // Fail fast instead of keeping a request waiting on a slow mail server.
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
  });
  return transporter;
}

/**
 * Sends an email. Without a mail server it only logs in development, and in tests it keeps the
 * message in `testOutbox` so tests can read the code that would have been emailed.
 */
export async function sendMail(mail: Mail): Promise<void> {
  if (!mailEnabled) {
    if (env.NODE_ENV === 'test') testOutbox.push(mail);
    else logger.warn({ to: mail.to, subject: mail.subject }, 'Email not sent: SMTP is not configured');
    return;
  }
  await getTransporter().sendMail({ from: env.MAIL_FROM ?? `Pulse <${env.SMTP_USER}>`, ...mail });
}

/** Checks the SMTP login (used once at startup, so a wrong password shows up in the logs). */
export async function verifyMailer(): Promise<void> {
  if (mailEnabled) await getTransporter().verify();
}
