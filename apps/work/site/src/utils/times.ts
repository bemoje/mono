/** Times as the site writes them. */
const MONTH_NAMES = [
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
const MONTH_SHORT_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const SECOND_MS = 1000
const MINUTE_S = 60
const HOUR_S = 60 * MINUTE_S
const DAY_S = 24 * HOUR_S
const WEEK_S = 7 * DAY_S
/** An age below this is `now`. */
const JUST_NOW_S = 10
/** An age below a minute is said in steps of this. */
const SECONDS_STEP_S = 10

function twoDigits(n: number): string {
  return String(n).padStart(2, '0')
}

/**
 * How long ago, in a word: now, 20 s, 4 min, 5 h, 3 d, then the day.
 *
 * @param now - Milliseconds since the epoch.
 */
export function age(now: number, iso: string): string {
  const then = Date.parse(iso)
  if (Number.isNaN(then)) {
    return ''
  }
  const seconds = Math.floor((now - then) / SECOND_MS)
  if (seconds < JUST_NOW_S) {
    return 'now'
  }
  if (seconds < MINUTE_S) {
    return `${Math.floor(seconds / SECONDS_STEP_S) * SECONDS_STEP_S} s`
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
  return `${day.getDate()} ${MONTH_SHORT_NAMES[day.getMonth()]}`
}

/**
 * How long ago, as a sentence ends: "just now", "4 min ago".
 *
 * @param now - Milliseconds since the epoch.
 */
export function ago(now: number, iso: string): string {
  const span = age(now, iso)
  return span === 'now' ? 'just now' : `${span} ago`
}

/** A span as the list's columns write it, a unit and no space: 6s, 47m, 2h, 3d. */
export function shortSpan(ms: number): string {
  const seconds = Math.max(0, Math.floor(ms / SECOND_MS))
  if (seconds < MINUTE_S) {
    return `${seconds}s`
  }
  if (seconds < HOUR_S) {
    return `${Math.floor(seconds / MINUTE_S)}m`
  }
  return seconds < DAY_S ? `${Math.floor(seconds / HOUR_S)}h` : `${Math.floor(seconds / DAY_S)}d`
}

/**
 * How long ago, as the list's columns write it: 6s, 47m, 2h, 3d.
 *
 * @param now - Milliseconds since the epoch.
 */
export function shortAge(now: number, iso: string): string {
  const then = Date.parse(iso)
  return Number.isNaN(then) ? '' : shortSpan(now - then)
}

/** The time of day: 12:04. */
export function clockTime(iso: string): string {
  const time = new Date(iso)
  return Number.isNaN(time.getTime()) ? '' : `${twoDigits(time.getHours())}:${twoDigits(time.getMinutes())}`
}

/** The time of day with seconds: 12:04:09. */
export function clockTimeWithSeconds(iso: string): string {
  const time = new Date(iso)
  return Number.isNaN(time.getTime()) ? '' : `${clockTime(iso)}:${twoDigits(time.getSeconds())}`
}

/** The day of a time as `2026-12-13`, in local time. */
export function localDay(iso: string): string {
  const time = new Date(iso)
  return Number.isNaN(time.getTime())
    ? ''
    : `${time.getFullYear()}-${twoDigits(time.getMonth() + 1)}-${twoDigits(time.getDate())}`
}

/** A time in full: `2026-12-13 12:04`; what is not a time, as it is. */
export function fullTime(iso: string): string {
  return localDay(iso) ? `${localDay(iso)} ${clockTime(iso)}` : iso
}

/** The clock today, else the day; nothing for a time that is none. */
function shortTime(now: number, iso: string): string {
  const time = new Date(iso)
  if (Number.isNaN(time.getTime())) {
    return ''
  }
  return localDay(iso) === localDay(new Date(now).toISOString())
    ? clockTime(iso)
    : `${time.getDate()} ${MONTH_SHORT_NAMES[time.getMonth()]}`
}

/**
 * A time in a style: its age, its clock or its short form; in full with no style.
 *
 * @param now - Milliseconds since the epoch.
 */
export function timeText(now: number, time: string, style?: 'age' | 'clock' | 'short'): string {
  if (style === 'age') {
    return age(now, time)
  }
  if (style === 'clock') {
    return clockTime(time)
  }
  return style === 'short' ? shortTime(now, time) : fullTime(time)
}

/**
 * A heading's words for a local day: `Today` with `Monday 14`, `Yesterday`, or the day in full.
 *
 * @param now - Milliseconds since the epoch.
 * @param day - A local day, as `localDay` writes it: `2026-12-13`.
 */
export function dayHeading(now: number, day: string): { readonly title: string; readonly sub: string } {
  const [year = 0, month = 1, date = 1] = day.split('-').map(Number)
  const named = new Date(year, month - 1, date)
  const name = `${DAY_NAMES[named.getDay()]} ${date}`
  const today = new Date(now)
  const isDay = (time: Date): boolean => {
    return localDay(time.toISOString()) === day
  }
  const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1, 12)
  if (isDay(new Date(today.getFullYear(), today.getMonth(), today.getDate(), 12))) {
    return { title: 'Today', sub: name }
  }
  return isDay(yesterday)
    ? { title: 'Yesterday', sub: name }
    : { title: `${name} ${MONTH_NAMES[named.getMonth()]}`, sub: '' }
}

/**
 * A time as the pane words it: `10:40 today`, `17:12 yesterday`, `09:15, 12 December`.
 *
 * @param now - Milliseconds since the epoch.
 */
export function whenWords(now: number, iso: string): string {
  const { title } = dayHeading(now, localDay(iso))
  const time = new Date(iso)
  return title === 'Today' || title === 'Yesterday'
    ? `${clockTime(iso)} ${title.toLowerCase()}`
    : `${clockTime(iso)}, ${time.getDate()} ${MONTH_NAMES[time.getMonth()]}`
}
