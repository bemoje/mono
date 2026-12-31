import type { Work } from './works'
import type { WrittenEvent } from '../events/writtenEvent'
import { findQuestion } from '../events/questions'
import { namedBy } from './workOrTask'
import { questionNumberOfName } from '../events/questions'
import { tasksOf } from '../tasks/tasks'
import { waitingQueuedItems } from '../queue/queuedItems'
import { worksOf } from './works'

/**
 * What the word after `--from` names, as a work keeps it: the handle of a work or a task, by any of its names, or the id
 * of an event, a question by `Q<n>`.
 *
 * @throws When it names nothing or several things, or a queued item, which is tied to a work by `yarn work start`.
 */
export function originNamed(events: readonly WrittenEvent[], word: string): string {
  const asked = word.trim()
  const number = questionNumberOfName(asked)
  if (number !== undefined) {
    const found = findQuestion(events, number)
    if (!found) {
      throw new Error(`--from ${asked}: no question has that number`)
    }
    return found.event.id
  }
  const event = events.find((one) => {
    return one.id === asked
  })
  return event ? event.id : handleNamedAsOrigin(events, asked)
}

function handleNamedAsOrigin(events: readonly WrittenEvent[], asked: string): string {
  const items = [...worksOf(events), ...tasksOf(events), ...waitingQueuedItems(events)]
  const [only, ...others] = asked ? namedBy(items, asked) : []
  if (!only) {
    throw new Error(`--from "${asked}" names no work, task, question or event`)
  }
  if (others.length > 0) {
    const names = [only, ...others].map((item) => {
      return item.handle
    })
    throw new Error(`--from "${asked}" names ${names.length}: ${names.join(', ')}`)
  }
  if (only.kind === 'queued') {
    throw new Error(
      `${only.handle} is a queued item: open the work without --from, then yarn work start ${only.handle} --as <work>`
    )
  }
  return only.handle
}

/**
 * What the work or task `handle` came from: what it was opened from, else the queued item that was started as it. None
 * when it came from nothing known.
 */
export function originOf(events: readonly WrittenEvent[], handle: string): string | undefined {
  const from = worksOf(events).find((work) => {
    return work.handle === handle
  })?.from
  if (from) {
    return from
  }
  const tie = events.find((event) => {
    return event.type === 'started' && event.queued !== undefined && (event.work ?? event.task) === handle
  })
  return tie?.type === 'started' ? tie.queued : undefined
}

/** The works opened from any of `origins`, each a handle or the id of an event. */
export function worksFrom(events: readonly WrittenEvent[], origins: ReadonlySet<string>): Work[] {
  return worksOf(events).filter((work) => {
    return work.from !== undefined && origins.has(work.from)
  })
}

/** What the work or task `handle` led to: the works opened from it, or from an event of it. */
export function worksLedToBy(events: readonly WrittenEvent[], handle: string): Work[] {
  const ofIt = events.flatMap((event) => {
    return (event.work ?? event.task) === handle ? [event.id] : []
  })
  return worksFrom(events, new Set([handle, ...ofIt]))
}
