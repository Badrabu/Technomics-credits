import type { Env } from "./env.ts";

export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  text: string;
}

export type EmailSender = (env: Env, message: EmailMessage) => Promise<boolean>;

export const sendEmail: EmailSender = async (env, message) => {
  const apiKey = env.RESEND_API_KEY?.trim();
  if (apiKey) {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: env.MAIL_FROM,
        to: message.to,
        subject: message.subject,
        html: message.html,
        text: message.text,
      }),
    });
    return response.ok;
  }

  if (env.DEV_LOG_EMAIL === "1") {
    console.log(`[DEV_LOG_EMAIL] to=${message.to} subject=${message.subject}\n${message.text}`);
    return true;
  }

  return false;
};
