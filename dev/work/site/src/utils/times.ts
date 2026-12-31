const MONTH_SHORT_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const
const SECOND_MS = 1000
const MINUTE_S = 60
const HOUR_MIN = 60
// Under this a span is said as a clock: `0:41`
const CLOCK_SPAN_S = 10 * MINUTE_S
// A day with no time of day, as a hold or a law may say it
const DAY_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/

/** A day: `30 Dec`, with the year when it is not this one. A text that is no time, as it is. */
export function dayText(
  /** Milliseconds since the epoch. */
  now: number,
  iso: string
): string {
  const time = dateOf(iso)
  return Number.isNaN(time.getTime()) ? iso : dayOf(time, now)
}

// The time a text says; a day with no time is that day where the page is
function dateOf(iso: string): Date {
  const [, year, month, day] = DAY_ONLY.exec(iso) ?? []
  return day ? new Date(Number(year), Number(month) - 1, Number(day)) : new Date(iso)
}

function dayOf(time: Date, now: number): string {
  const day = `${time.getDate()} ${MONTH_SHORT_NAMES[time.getMonth()]}`
  return time.getFullYear() === new Date(now).getFullYear() ? day : `${day} ${time.getFullYear()}`
}

/**
 * A time, the one way the site says it: `22:58` today, `30 Dec 22:58` this year, `30 Dec 2025 22:58` before. A day
 * with no time of day is said as a day, and a text that is no time as it is.
 */
export function timeText(
  /** Milliseconds since the epoch. */
  now: number,
  iso: string
): string {
  const time = dateOf(iso)
  if (Number.isNaN(time.getTime()) || DAY_ONLY.test(iso)) {
    return dayText(now, iso)
  }
  const isToday = time.toDateString() === new Date(now).toDateString()
  return isToday ? clockOf(time) : `${dayOf(time, now)} ${clockOf(time)}`
}

function clockOf(time: Date): string {
  return `${twoDigits(time.getHours())}:${twoDigits(time.getMinutes())}`
}

function twoDigits(n: number): string {
  return String(n).padStart(2, '0')
}

/** A time in full, `2026-12-13 12:04`, for a title; what is not a time, as it is. */
export function fullTime(iso: string): string {
  const time = dateOf(iso)
  if (Number.isNaN(time.getTime()) || DAY_ONLY.test(iso)) {
    return iso
  }
  const day = `${time.getFullYear()}-${twoDigits(time.getMonth() + 1)}-${twoDigits(time.getDate())}`
  return `${day} ${clockOf(time)}`
}

/** How long it has been since `iso`; nothing for a text that is no time. */
export function sinceText(
  /** Milliseconds since the epoch. */
  now: number,
  iso: string
): string {
  const then = Date.parse(iso)
  return Number.isNaN(then) ? '' : durationText(now - then)
}

// A span: `0:41` under ten minutes, then `11 min`, `2 h 5 min`
function durationText(ms: number): string {
  const seconds = Math.max(0, Math.floor(ms / SECOND_MS))
  if (seconds < CLOCK_SPAN_S) {
    return `${Math.floor(seconds / MINUTE_S)}:${twoDigits(seconds % MINUTE_S)}`
  }
  const minutes = Math.floor(seconds / MINUTE_S)
  if (minutes < HOUR_MIN) {
    return `${minutes} min`
  }
  const rest = minutes % HOUR_MIN
  return `${Math.floor(minutes / HOUR_MIN)} h${rest ? ` ${rest} min` : ''}`
}

/** A text that begins with a day, as what a hold waits until may, with that day said the site's way. */
export function untilText(
  /** Milliseconds since the epoch. */
  now: number,
  until: string
): string {
  return until.replace(/^\d{4}-\d{2}-\d{2}/, (day) => {
    return dayText(now, day)
  })
}
