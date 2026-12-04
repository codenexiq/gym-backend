import type { Mail } from './mailer.js';

const escape = (text: string) =>
  text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

type CodeMailInput = {
  to: string;
  name: string;
  subject: string;
  heading: string;
  intro: string;
  code: string;
  minutes: number;
  /** Why they got this email, shown at the bottom. */
  footer: string;
};

/** A simple branded email with a one-time code, as HTML and plain text. */
function codeMail({ to, name, subject, heading, intro, code, minutes, footer }: CodeMailInput): Mail {
  const greeting = name ? `Hi ${name.split(' ')[0]},` : 'Hi,';
  const text = [
    greeting,
    '',
    intro,
    '',
    `Your code: ${code}`,
    `It expires in ${minutes} minutes.`,
    '',
    footer,
    '',
    '— Pulse',
  ].join('\n');

  const html = `<!doctype html>
<html><body style="margin:0;background:#f3f3ef;font-family:Arial,Helvetica,sans-serif;color:#111111">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f3ef;padding:32px 16px">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:460px;background:#ffffff;border-radius:20px;padding:32px">
        <tr><td>
          <div style="display:inline-block;background:#c9f23a;border-radius:10px;padding:6px 12px;font-weight:bold;font-size:14px;letter-spacing:1px">PULSE</div>
          <h1 style="font-size:22px;margin:24px 0 8px">${escape(heading)}</h1>
          <p style="font-size:15px;line-height:22px;color:#3a3a36;margin:0 0 4px">${escape(greeting)}</p>
          <p style="font-size:15px;line-height:22px;color:#3a3a36;margin:0 0 24px">${escape(intro)}</p>
          <div style="background:#0d0d0d;color:#c9f23a;border-radius:14px;padding:18px;text-align:center;font-size:34px;font-weight:bold;letter-spacing:12px">${escape(code)}</div>
          <p style="font-size:13px;color:#6b6b66;margin:16px 0 0">This code expires in ${minutes} minutes. Never share it with anyone.</p>
          <p style="font-size:12px;color:#9a9a94;margin:24px 0 0">${escape(footer)}</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`;

  return { to, subject, text, html };
}

export function verificationCodeMail(to: string, name: string, code: string, minutes: number): Mail {
  return codeMail({
    to,
    name,
    code,
    minutes,
    subject: `${code} is your Pulse verification code`,
    heading: 'Confirm your email',
    intro: 'Enter this code in the Pulse app to finish creating your account.',
    footer: "You're receiving this because this address was used to sign up for Pulse. If that wasn't you, you can ignore this email.",
  });
}

export function passwordResetCodeMail(to: string, name: string, code: string, minutes: number): Mail {
  return codeMail({
    to,
    name,
    code,
    minutes,
    subject: `${code} is your Pulse password reset code`,
    heading: 'Reset your password',
    intro: 'Enter this code in the Pulse app, then choose a new password.',
    footer: "If you didn't ask to reset your password, you can ignore this email; your password stays the same.",
  });
}
