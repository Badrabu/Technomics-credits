export interface Env {
  DB: D1Database;
  ASSETS?: Fetcher;
  APP_URL: string;
  MAIL_FROM: string;
  DEV_LOG_EMAIL?: string;
  RESEND_API_KEY?: string;
  /** Optional secret used to salt hashed client IPs for sign-in rate limits. */
  RATE_LIMIT_SALT?: string;
  STRIPE_SECRET_KEY?: string;
  STRIPE_WEBHOOK_SECRET?: string;
}
