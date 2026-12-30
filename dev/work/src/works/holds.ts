import type { HoldStart } from '../events/writtenEvent'
import type { WrittenEvent } from '../events/writtenEvent'
import { localDayOf } from '../events/localDayOf'

/** That a work or a task waits: until a day, or until what was said. */
export type Hold = {
  /** As it was said: a date first, or what it waits on. */
  readonly until: string
  /** The date that begins with; none for a hold on words, which never comes due. */
  readonly dueOn?: string
  /** What happens once it is due. */
  readonly starts: HoldStart
  /** When the owner asked on the site to start it. */
  readonly startAskedAt?: string
}

const DATE_FIRST_PATTERN = /^\d{4}-\d{2}-\d{2}(?!\d)/
const DATE_LENGTH = '2026-12-12'.length

/** The hold the work or task `handle` is under, the last said; none when it was never held, or was started since. */
export function holdOf(events: readonly WrittenEvent[], handle: string): Hold | undefined {
  const isOfHandle = (event: WrittenEvent) => {
    return (event.work ?? event.task) === handle
  }
  const lastIndex = events.findLastIndex((event) => {
    return (event.type === 'held' || event.type === 'started') && isOfHandle(event)
  })
  const last = events[lastIndex]
  if (last?.type !== 'held') {
    return undefined
  }
  const dueOn = dateFirstIn(last.until)
  const asked = events.slice(lastIndex).find((event) => {
    return event.type === 'start-asked' && isOfHandle(event)
  })
  return {
    until: last.until,
    ...(dueOn ? { dueOn } : {}),
    starts: last.starts,
    ...(asked ? { startAskedAt: asked.at } : {}),
  }
}

/** Whether the day a hold waits for has come, by the local date. */
export function isHoldDue(
  hold: Hold,
  /** Milliseconds since 1970. */
  now: number
): boolean {
  return hold.dueOn !== undefined && hold.dueOn <= localDayOf(new Date(now))
}

/** That a work or a task is on hold, until what, and what ends it. */
export function onHoldWords(handle: string, until: string): string {
  return `${handle} is on hold until ${until}, and yarn work start ${handle} ends that`
}

/** Why a work or a task cannot be held so: it would never come due as asked. None when it can. */
export function holdProblem(asked: Pick<Hold, 'until' | 'starts'>): string | undefined {
  if (dateFirstIn(asked.until) !== undefined) {
    return undefined
  }
  if (DATE_FIRST_PATTERN.test(asked.until)) {
    return `"${asked.until}" begins with a date that is none`
  }
  return asked.starts === 'itself'
    ? `"${asked.until}" does not begin with a date (2026-12-19), so it never starts itself`
    : undefined
}

function dateFirstIn(text: string): string | undefined {
  const date = DATE_FIRST_PATTERN.exec(text)?.[0]
  return date !== undefined && isDate(date) ? date : undefined
}

// A day past the end of its month is read as one of the next
function isDate(date: string): boolean {
  const time = Date.parse(`${date}T00:00:00Z`)
  return !Number.isNaN(time) && new Date(time).toISOString().slice(0, DATE_LENGTH) === date
}
