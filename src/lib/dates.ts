/**
 * All dates and times on the site are shown in New Jersey time, whatever time zone the server runs in.
 *
 * Two kinds of date:
 *  - moments (createdAt, interview times)      → fmtDate
 *  - calendar days (deadline, startDate), which are stored as midnight UTC → fmtDay
 */
export const SITE_TZ = "America/New_York";
const DAY_MS = 86_400_000;

const STYLES = {
  date: { month: "short", day: "numeric", year: "numeric" },
  short: { month: "short", day: "numeric" },
  long: { month: "long", day: "numeric", year: "numeric" },
  weekday: { weekday: "short", month: "short", day: "numeric" },
  weekdayLong: { weekday: "long", month: "long", day: "numeric" },
  month: { month: "short" },
  day: { day: "numeric" },
  time: { hour: "numeric", minute: "2-digit" },
  dateTime: { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" },
  weekdayTime: { weekday: "short", hour: "numeric", minute: "2-digit" },
  meeting: { weekday: "short", month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit", timeZoneName: "short" },
} satisfies Record<string, Intl.DateTimeFormatOptions>;
export type DateStyle = keyof typeof STYLES;

/** Format a moment in New Jersey time. */
export const fmtDate = (d: Date | string | number, style: DateStyle = "date") =>
  new Intl.DateTimeFormat("en-US", { ...STYLES[style], timeZone: SITE_TZ }).format(new Date(d));

/** Format a calendar day (deadline or start date) without shifting it. */
export const fmtDay = (d: Date | string | number, style: DateStyle = "date") =>
  new Intl.DateTimeFormat("en-US", { ...STYLES[style], timeZone: "UTC" }).format(new Date(d));

/** The date in New Jersey as YYYY-MM-DD. */
export function siteDay(d: Date | string | number = new Date()) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", { timeZone: SITE_TZ, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date(d)).map((x) => [x.type, x.value]),
  );
  return `${p.year}-${p.month}-${p.day}`;
}

/** The time in New Jersey as HH:MM, 24-hour. */
export const siteTime = (d: Date | string | number) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: SITE_TZ, hour: "2-digit", minute: "2-digit" }).format(new Date(d));

/** Today in New Jersey, as midnight UTC. Compare deadlines with this. */
export const siteToday = () => new Date(`${siteDay()}T00:00:00Z`);

/** Whole days from today in New Jersey until a calendar day. */
export const daysUntil = (day: Date | string) => Math.floor(new Date(day).getTime() / DAY_MS) - siteToday().getTime() / DAY_MS;

/** "Today", "Tomorrow" or "Yesterday" for a moment, or null. */
export function relativeDay(d: Date | string) {
  const diff = (new Date(`${siteDay(d)}T00:00:00Z`).getTime() - siteToday().getTime()) / DAY_MS;
  return diff === 0 ? "Today" : diff === 1 ? "Tomorrow" : diff === -1 ? "Yesterday" : null;
}

/** Turn a New Jersey wall-clock date and time into a moment, allowing for daylight saving. */
export function fromSiteTime(date: string, time: string) {
  const wall = new Date(`${date}T${time}:00Z`).getTime();
  let t = wall;
  for (let i = 0; i < 2; i++) t += wall - new Date(`${siteDay(t)}T${siteTime(t)}:00Z`).getTime();
  return new Date(t);
}
