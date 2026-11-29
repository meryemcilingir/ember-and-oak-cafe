/**
 * Opening-hours logic. Pure functions — used at build time (hours tables) and in the
 * browser (live "Open now / Closed" indicator), always in the café's own time zone.
 */
import type { DayKey, HoursConfig, TimeFormat, TimeRange } from '../types/config';

export const DAYS: DayKey[] = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

const toMinutes = (t: string) => {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
};

/** "17:00" -> "5:00 PM" / "17:00" (locale aware). */
export function formatTime(t: string, locale: string, format: TimeFormat): string {
  const [h, m] = t.split(':').map(Number);
  const d = new Date(Date.UTC(2024, 0, 1, h, m));
  return new Intl.DateTimeFormat(locale, {
    hour: format === '24h' ? '2-digit' : 'numeric',
    minute: m === 0 && format === '12h' ? undefined : '2-digit',
    hour12: format === '12h',
    timeZone: 'UTC',
  }).format(d);
}

export function formatRange(r: TimeRange, locale: string, format: TimeFormat): string {
  return `${formatTime(r.open, locale, format)} – ${formatTime(r.close, locale, format)}`;
}

/** Day name in the site language. 0 = Monday. */
export function dayName(index: number, locale: string, style: 'long' | 'short' = 'long'): string {
  // 2024-01-01 was a Monday
  return new Intl.DateTimeFormat(locale, { weekday: style, timeZone: 'UTC' }).format(new Date(Date.UTC(2024, 0, 1 + index)));
}

/** Groups consecutive days with identical hours: "Mon – Thu  7 AM – 5 PM". */
export function groupWeek(hours: HoursConfig, locale: string, format: TimeFormat, closedLabel: string) {
  const rows: { days: string; hours: string; dayIndexes: number[] }[] = [];
  const key = (d: DayKey) => JSON.stringify(hours.week[d]);
  let start = 0;
  for (let i = 1; i <= 7; i++) {
    if (i < 7 && key(DAYS[i]) === key(DAYS[start])) continue;
    const ranges = hours.week[DAYS[start]];
    const end = i - 1;
    rows.push({
      days: start === end ? dayName(start, locale, 'short') : `${dayName(start, locale, 'short')} – ${dayName(end, locale, 'short')}`,
      hours: ranges.length ? ranges.map((r) => formatRange(r, locale, format)).join(', ') : closedLabel,
      dayIndexes: Array.from({ length: end - start + 1 }, (_, k) => start + k),
    });
    start = i;
  }
  return rows;
}

/** Current weekday (0 = Monday), minutes since midnight and ISO date, in the given time zone. */
export function nowInZone(timeZone: string, date = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hour12: false, weekday: 'short',
    }).formatToParts(date).map((p) => [p.type, p.value]),
  );
  const weekday = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(parts.weekday);
  const hour = Number(parts.hour) % 24; // some engines print "24" for midnight
  return { weekday, minutes: hour * 60 + Number(parts.minute), isoDate: `${parts.year}-${parts.month}-${parts.day}` };
}

function addDays(isoDate: string, n: number) {
  const d = new Date(`${isoDate}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Ranges that apply on a specific date (exceptions win over the weekly schedule). */
export function rangesFor(hours: HoursConfig, isoDate: string, weekday: number): TimeRange[] {
  const ex = hours.exceptions.find((e) => e.date === isoDate);
  if (ex) return ex.closed ? [] : ex.ranges ?? [];
  return hours.week[DAYS[weekday]];
}

export type OpenStatus =
  | { open: true; closesAt: string }
  | { open: false; opensAt: string | null; daysAhead: number; weekday: number };

export function getStatus(hours: HoursConfig, timeZone: string, date = new Date()): OpenStatus {
  const { weekday, minutes, isoDate } = nowInZone(timeZone, date);

  // Still open from yesterday's past-midnight range?
  const yWeekday = (weekday + 6) % 7;
  for (const r of rangesFor(hours, addDays(isoDate, -1), yWeekday)) {
    const o = toMinutes(r.open), c = toMinutes(r.close);
    if (c < o && minutes < c) return { open: true, closesAt: r.close };
  }
  for (const r of rangesFor(hours, isoDate, weekday)) {
    const o = toMinutes(r.open), c = toMinutes(r.close);
    const overnight = c < o;
    if (minutes >= o && (overnight || minutes < c)) return { open: true, closesAt: r.close };
  }
  // Find next opening within the coming week.
  for (let d = 0; d <= 7; d++) {
    const wd = (weekday + d) % 7;
    const next = rangesFor(hours, addDays(isoDate, d), wd)
      .filter((r) => d > 0 || toMinutes(r.open) > minutes)
      .sort((a, b) => toMinutes(a.open) - toMinutes(b.open))[0];
    if (next) return { open: false, opensAt: next.open, daysAhead: d, weekday: wd };
  }
  return { open: false, opensAt: null, daysAhead: 0, weekday };
}

/** Upcoming exceptions (today and later), for "Holiday hours" notes. */
export function upcomingExceptions(hours: HoursConfig, timeZone: string, withinDays = 30, date = new Date()) {
  const today = nowInZone(timeZone, date).isoDate;
  const limit = addDays(today, withinDays);
  return hours.exceptions.filter((e) => e.date >= today && e.date <= limit).sort((a, b) => a.date.localeCompare(b.date));
}
