export type FetchLike = typeof fetch;

export interface SecGetResult {
  ok: boolean;
  status: number;
  body: string;
  url: string;
  error?: string;
}

export function sanitizeSecUserAgent(raw: string | undefined | null): string {
  if (typeof raw !== "string") return "";
  let value = raw.replace(/\r\n|\r|\n/g, " ");
  value = value.replace(/[ \t\f\v]+/g, " ").trim();
  let previous = "";
  while (value !== previous && value.length >= 2) {
    previous = value;
    const open = value[0];
    const close = value[value.length - 1];
    if ((open === '"' && close === '"') || (open === "'" && close === "'")) {
      value = value.slice(1, -1).replace(/\r\n|\r|\n/g, " ");
      value = value.replace(/[ \t\f\v]+/g, " ").trim();
    }
  }
  return value;
}

export function secUserAgentMissingEmailMessage(): string {
  return "SEC_USER_AGENT has no contact email after removing line breaks, surrounding quotes, and extra whitespace. EDGAR was not called. Set a repo variable or secret such as: Technomics AI Capital Stack Monitor (you@example.com).";
}

export function createSecGet(options: {
  userAgent: string;
  fetchImpl?: FetchLike;
  minIntervalMs?: number;
  sleep?: (ms: number) => Promise<void>;
  now?: () => number;
  maxRetries?: number;
}): (url: string) => Promise<SecGetResult> {
  const userAgent = sanitizeSecUserAgent(options.userAgent);
  const fetchImpl = options.fetchImpl ?? fetch;
  const minIntervalMs = options.minIntervalMs ?? 200;
  const sleep = options.sleep ?? ((ms: number) => new Promise((resolve) => setTimeout(resolve, ms)));
  const now = options.now ?? (() => Date.now());
  const maxRetries = options.maxRetries ?? 3;
  let last = now() - minIntervalMs;
  let chain: Promise<void> = Promise.resolve();

  async function once(url: string): Promise<SecGetResult> {
    const wait = minIntervalMs - (now() - last);
    if (wait > 0) await sleep(wait);
    last = now();
    try {
      const response = await fetchImpl(url, {
        headers: {
          "User-Agent": userAgent,
          Accept: "application/json, text/html;q=0.9",
          "Accept-Encoding": "gzip, deflate",
        },
      });
      const body = await response.text();
      return { ok: response.ok, status: response.status, body, url };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      return { ok: false, status: 0, body: "", url, error: message };
    }
  }

  return (url: string) => {
    const run = chain.then(async () => {
      let attempt = 0;
      let result = await once(url);
      while ((result.status === 429 || result.status === 503) && attempt < maxRetries) {
        const delay = 2000 * 2 ** attempt;
        await sleep(delay);
        attempt += 1;
        result = await once(url);
      }
      if (!result.ok && result.status === 403) {
        result = {
          ...result,
          error: result.body.includes("Undeclared Automated Tool")
            ? "SEC returned 403 Undeclared Automated Tool. SEC_USER_AGENT needs an application name and a contact email."
            : "SEC returned 403.",
        };
      }
      return result;
    });
    chain = run.then(
      () => undefined,
      () => undefined,
    );
    return run;
  };
}

export function userAgentLooksDeclared(userAgent: string | undefined): boolean {
  if (!userAgent) return false;
  const value = userAgent.trim();
  return value.length >= 12 && value.includes("@") && !/mozilla\/5\.0/i.test(value);
}

export async function fetchJson(
  fetchImpl: FetchLike,
  url: string,
  headers: Record<string, string>,
): Promise<{ ok: boolean; status: number; body: unknown; error?: string }> {
  try {
    const response = await fetchImpl(url, { headers });
    const text = await response.text();
    if (!response.ok) {
      return { ok: false, status: response.status, body: text.slice(0, 300), error: `HTTP ${response.status}` };
    }
    try {
      return { ok: true, status: response.status, body: JSON.parse(text) as unknown };
    } catch {
      return { ok: false, status: response.status, body: text.slice(0, 300), error: "Response was not JSON." };
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return { ok: false, status: 0, body: null, error: message };
  }
}

export function redactSecrets(value: string, secrets: readonly string[]): string {
  let next = value;
  for (const secret of secrets) {
    if (secret && secret.length > 3) next = next.split(secret).join("[redacted]");
  }
  return next;
}
