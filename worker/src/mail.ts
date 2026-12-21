import type { Env } from "./env.ts";

export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  text: string;
}

export type EmailSender = (env: Env, message: EmailMessage) => Promise<boolean>;

/**
 * Sends through Resend. Returns false on any failure and writes one structured
 * console.error line so Workers Logs shows why. Never logs the recipient or the body,
 * because the body carries the one-time sign-in link.
 */
export const sendEmail: EmailSender = async (env, message) => {
  const apiKey = env.RESEND_API_KEY?.trim();
  if (apiKey) {
    try {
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
      if (!response.ok) {
        const detail = (await response.text().catch(() => "")).slice(0, 300);
        console.error(
          JSON.stringify({ event: "email_send_failed", provider: "resend", status: response.status, detail }),
        );
        return false;
      }
      return true;
    } catch (err) {
      console.error(
        JSON.stringify({
          event: "email_send_failed",
          provider: "resend",
          error: err instanceof Error ? err.message : String(err),
        }),
      );
      return false;
    }
  }

  if (env.DEV_LOG_EMAIL === "1") {
    console.log(`[DEV_LOG_EMAIL] to=${message.to} subject=${message.subject}\n${message.text}`);
    return true;
  }

  console.error(
    JSON.stringify({
      event: "email_not_configured",
      hint: "Set the RESEND_API_KEY secret, or DEV_LOG_EMAIL=1 for local development.",
    }),
  );
  return false;
};
