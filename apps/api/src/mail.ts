import nodemailer from 'nodemailer';
import { env } from './env.js';

const transport = nodemailer.createTransport({
  host: env.SMTP_HOST,
  port: env.SMTP_PORT,
  secure: env.SMTP_PORT === 465,
  // With a password, never talk to the mail server unencrypted.
  requireTLS: env.SMTP_USER !== undefined && env.SMTP_PORT !== 465,
  ...(env.SMTP_USER !== undefined && env.SMTP_PASS !== undefined
    ? { auth: { user: env.SMTP_USER, pass: env.SMTP_PASS } }
    : {}),
  // Someone is waiting on "Sending…", so give up early.
  connectionTimeout: 5_000,
  greetingTimeout: 5_000,
  socketTimeout: 10_000,
});

export async function sendCode(email: string, code: string): Promise<void> {
  await transport.sendMail({
    from: env.MAIL_FROM,
    to: email,
    subject: 'Your MemeX sign-in code',
    text: [
      `Your MemeX sign-in code is ${code}`,
      'It works once, for the next 10 minutes. Never share it: MemeX will never ask you for it.',
      'Didn’t ask for this? You can ignore this email.',
    ].join('\n\n'),
  });
}
