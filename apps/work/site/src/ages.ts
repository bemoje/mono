/** Times as the site writes them. */
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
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

/** The time of day: 12:04. */
export function clock(iso: string): string {
  const time = new Date(iso)
  return Number.isNaN(time.getTime()) ? '' : `${pad(time.getHours())}:${pad(time.getMinutes())}`
}
