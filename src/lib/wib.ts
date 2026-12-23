import type { QuotaPeriod } from "./types";

export const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;
export const DAY_MS = 24 * 60 * 60 * 1000;

export interface WibParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  weekday: number;
}

export interface PeriodBounds {
  start: Date;
  end: Date;
  resetAt: Date;
}

export function getWibParts(date: Date): WibParts {
  const d = new Date(date.getTime() + WIB_OFFSET_MS);
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth(),
    day: d.getUTCDate(),
    hour: d.getUTCHours(),
    minute: d.getUTCMinutes(),
    second: d.getUTCSeconds(),
    weekday: d.getUTCDay(),
  };
}

export function startOfWibDay(date: Date): Date {
  const p = getWibParts(date);
  return new Date(Date.UTC(p.year, p.month, p.day) - WIB_OFFSET_MS);
}

export function addWibDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * DAY_MS);
}

export function getPeriodBounds(period: QuotaPeriod, at: Date = new Date()): PeriodBounds {
  const p = getWibParts(at);
  const dayStart = startOfWibDay(at).getTime();
  let start: number;
  let end: number;

  if (period === "DAILY") {
    start = dayStart;
    end = dayStart + DAY_MS;
  } else if (period === "WEEKLY") {
    const daysSinceMonday = (p.weekday + 6) % 7;
    start = dayStart - daysSinceMonday * DAY_MS;
    end = start + 7 * DAY_MS;
  } else {
    start = Date.UTC(p.year, p.month, 1) - WIB_OFFSET_MS;
    end = Date.UTC(p.year, p.month + 1, 1) - WIB_OFFSET_MS;
  }

  return { start: new Date(start), end: new Date(end), resetAt: new Date(end) };
}

export function isWithinBounds(value: Date | string, bounds: PeriodBounds): boolean {
  const t = (typeof value === "string" ? new Date(value) : value).getTime();
  return t >= bounds.start.getTime() && t < bounds.end.getTime();
}

const DATE_PARAM_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function toWibDateString(date: Date): string {
  const p = getWibParts(date);
  return `${p.year}-${String(p.month + 1).padStart(2, "0")}-${String(p.day).padStart(2, "0")}`;
}

export function parseDateParam(value: string): Date | null {
  const m = DATE_PARAM_RE.exec(value);
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  const utc = new Date(Date.UTC(year, month - 1, day));
  if (
    utc.getUTCFullYear() !== year ||
    utc.getUTCMonth() !== month - 1 ||
    utc.getUTCDate() !== day
  ) {
    return null;
  }
  return new Date(utc.getTime() - WIB_OFFSET_MS);
}

export function parseWibDateEndExclusive(value: string): Date | null {
  const start = parseDateParam(value);
  return start ? new Date(start.getTime() + DAY_MS) : null;
}

export function diffDaysInclusive(start: string, end: string): number | null {
  const s = parseDateParam(start);
  const e = parseDateParam(end);
  if (!s || !e) return null;
  return Math.round((e.getTime() - s.getTime()) / DAY_MS) + 1;
}

export function formatWibDateTime(value: Date | string, withSeconds = false): string {
  const date = typeof value === "string" ? new Date(value) : value;
  const text = new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    ...(withSeconds ? { second: "2-digit" } : {}),
    hourCycle: "h23",
  }).format(date);
  return `${text} WIB`;
}

export function formatWibTime(value: Date | string): string {
  const date = typeof value === "string" ? new Date(value) : value;
  const text = new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(date);
  return `${text} WIB`;
}

export function formatWibDateLong(
  value: Date | string,
  opts: { weekday?: boolean } = {},
): string {
  const date = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    ...(opts.weekday ? { weekday: "long" } : {}),
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

export function formatWibDateShort(value: Date | string): string {
  const date = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function formatWibDayMonth(value: Date | string): string {
  const date = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "2-digit",
    month: "short",
  }).format(date);
}

export function formatWibWeekdayShort(value: Date | string): string {
  const date = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    weekday: "short",
  }).format(date);
}

export function formatWibChartDay(value: Date | string): string {
  const date = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    weekday: "short",
    day: "numeric",
  }).format(date);
}
