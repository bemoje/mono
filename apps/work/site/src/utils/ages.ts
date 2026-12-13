/** Times as the site writes them. */
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const MONTHS_LONG = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const SECOND_MS = 1000
const MINUTE_S = 60
const HOUR_S = 60 * MINUTE_S
const DAY_S = 24 * HOUR_S
const WEEK_S = 7 * DAY_S
const NOW_S = 10

function pad(n: number): string {
  return String(n).padStart(2, '0')
}

/** How long ago, in a word: now, 20 s, 4 min, 5 h, 3 d, then the day. */
export function age(now: number, iso: string): string {
  const then = Date.parse(iso)
  if (Number.isNaN(then)) {
    return ''
  }
  const seconds = Math.floor((now - then) / SECOND_MS)
  if (seconds < NOW_S) {
    return 'now'
  }
  if (seconds < MINUTE_S) {
    return `${Math.floor(seconds / NOW_S) * NOW_S} s`
  }
  if (seconds < HOUR_S) {
    return `${Math.floor(seconds / MINUTE_S)} min`
  }
  if (seconds < DAY_S) {
    return `${Math.floor(seconds / HOUR_S)} h`
  }
  if (seconds < WEEK_S) {
    return `${Math.floor(seconds / DAY_S)} d`
  }
  const day = new Date(then)
  return `${day.getDate()} ${MONTHS[day.getMonth()]}`
}

/** How long ago, as a sentence ends: "just now", "4 min ago". */
export function ago(now: number, iso: string): string {
  const span = age(now, iso)
  return span === 'now' ? 'just now' : `${span} ago`
}

/** A span as the list's columns write it, a unit and no space: 6s, 47m, 2h, 3d. */
export function spanShort(ms: number): string {
  const seconds = Math.max(0, Math.floor(ms / SECOND_MS))
  if (seconds < MINUTE_S) {
    return `${seconds}s`
  }
  if (seconds < HOUR_S) {
    return `${Math.floor(seconds / MINUTE_S)}m`
  }
  return seconds < DAY_S ? `${Math.floor(seconds / HOUR_S)}h` : `${Math.floor(seconds / DAY_S)}d`
}

/** How long ago, as the list's columns write it: 6s, 47m, 2h, 3d. */
export function ageShort(now: number, iso: string): string {
  const then = Date.parse(iso)
  return Number.isNaN(then) ? '' : spanShort(now - then)
}

/** The time of day: 12:04. */
export function clock(iso: string): string {
  const time = new Date(iso)
  return Number.isNaN(time.getTime()) ? '' : `${pad(time.getHours())}:${pad(time.getMinutes())}`
}

/** The time of day with seconds: 12:04:09. */
export function clockSeconds(iso: string): string {
  const time = new Date(iso)
  return Number.isNaN(time.getTime()) ? '' : `${clock(iso)}:${pad(time.getSeconds())}`
}

/** The day of a time as `2026-12-13`, in local time. */
export function dayKey(iso: string): string {
  const time = new Date(iso)
  return Number.isNaN(time.getTime())
    ? ''
    : `${time.getFullYear()}-${pad(time.getMonth() + 1)}-${pad(time.getDate())}`
}

/** A time in full: `2026-12-13 12:04`; what is not a time, as it is. */
export function full(iso: string): string {
  return dayKey(iso) ? `${dayKey(iso)} ${clock(iso)}` : iso
}

/** A day as a heading: "Today, Friday 20 November". */
export function dayLabel(now: number, iso: string): string {
  const time = new Date(iso)
  if (Number.isNaN(time.getTime())) {
    return ''
  }
  const name = `${DAYS[time.getDay()]} ${time.getDate()} ${MONTHS_LONG[time.getMonth()]}`
  const key = dayKey(iso)
  if (key === dayKey(new Date(now).toISOString())) {
    return `Today, ${name}`
  }
  return key === dayKey(new Date(now - DAY_S * SECOND_MS).toISOString()) ? `Yesterday, ${name}` : name
}

/** The clock today, else the day. */
function short(now: number, iso: string): string {
  const time = new Date(iso)
  return dayKey(iso) === dayKey(new Date(now).toISOString())
    ? clock(iso)
    : `${time.getDate()} ${MONTHS[time.getMonth()]}`
}

/** A time as its value says: in full with its age, or as its age, its clock or its short form alone. */
export function timeText(now: number, time: string, as?: 'age' | 'clock' | 'short'): string {
  if (as === 'age') {
    return age(now, time)
  }
  if (as === 'clock') {
    return clock(time)
  }
  return as === 'short' ? short(now, time) : full(time)
}
