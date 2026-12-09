const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function laDateString(now: Date): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Los_Angeles",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  const day = parts.find((part) => part.type === "day")?.value;
  if (!year || !month || !day) {
    return now.toISOString().slice(0, 10);
  }
  return `${year}-${month}-${day}`;
}

export function displayDateLong(iso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!match) return iso.trim();
  const monthIndex = Number(match[2]) - 1;
  const day = Number(match[3]);
  const month = MONTHS[monthIndex];
  if (!month || !Number.isFinite(day)) return iso.trim();
  return `${month} ${day}, ${match[1]}`;
}

export function addIsoDays(iso: string, days: number): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return iso;
  const stamp = Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  const next = new Date(stamp + days * 86400000);
  return next.toISOString().slice(0, 10);
}

export function isoDaysBetween(start: string, end: string): number {
  const a = /^(\d{4})-(\d{2})-(\d{2})$/.exec(start);
  const b = /^(\d{4})-(\d{2})-(\d{2})$/.exec(end);
  if (!a || !b) return 0;
  const startMs = Date.UTC(Number(a[1]), Number(a[2]) - 1, Number(a[3]));
  const endMs = Date.UTC(Number(b[1]), Number(b[2]) - 1, Number(b[3]));
  return Math.round((endMs - startMs) / 86400000);
}

export function businessDaysBetween(start: string, end: string): number {
  const a = /^(\d{4})-(\d{2})-(\d{2})$/.exec(start.trim());
  const b = /^(\d{4})-(\d{2})-(\d{2})$/.exec(end.trim());
  if (!a || !b) return 0;
  const startMs = Date.UTC(Number(a[1]), Number(a[2]) - 1, Number(a[3]));
  const endMs = Date.UTC(Number(b[1]), Number(b[2]) - 1, Number(b[3]));
  if (endMs <= startMs) return 0;
  let count = 0;
  for (let ms = startMs + 86400000; ms <= endMs; ms += 86400000) {
    const day = new Date(ms).getUTCDay();
    if (day >= 1 && day <= 5) count += 1;
  }
  return count;
}
