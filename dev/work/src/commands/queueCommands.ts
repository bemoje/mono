import type { QueuedItem } from '../queue/queuedItems'
import type { RecordingContext } from './recordingContext'
import type { WorkOrTask } from '../works/workOrTask'
import type { WrittenEvent } from '../events/writtenEvent'
import { appendEvents } from '../database/eventsTable'
import { ownerField } from './holdCommands'
import { queuedHandle } from '../works/workNames'
import { queuedItemsOf } from '../queue/queuedItems'
import { requireOneOpen } from '../works/workOrTask'
import { requireOneOpenWorkOrTask } from '../works/requireOneOpenWorkOrTask'
import { takeNumber } from '../database/handleNumbers'
import { titleSlug } from '../works/workNames'
import { waitingQueuedItems } from '../queue/queuedItems'

// The start of a Windows path, as `C:/`: Git Bash makes one of words that begin
// with `/`, as a slash command does
const WINDOWS_PATH_PATTERN = /^[A-Za-z]:\//

/**
 * Queues a thing to do later, with the words that start it: takes its number and records it.
 *
 * @throws When its title names nothing, there are no words, or Git Bash made a path of them.
 */
export function queueItem(
  context: RecordingContext,
  asked: { readonly title: string; readonly start: string }
): QueuedItem {
  const start = asked.start.trim()
  if (process.env.MSYSTEM && WINDOWS_PATH_PATTERN.test(start)) {
    throw new Error(
      `Git Bash made the start words a path: ${start}. Begin them with a space: --start " /work ..."`
    )
  }
  if (!titleSlug(asked.title) || !start) {
    // Before a number is taken for it
    throw new Error('a queued item needs a title with a letter or a digit, and the words that start it')
  }
  const queued = queuedHandle(takeNumber(context.mainCheckout, 'queued'), asked.title)
  const written = appendEvents(context.mainCheckout, [
    { type: 'queued', by: context.by, queued, title: asked.title, start },
  ])
  // The event just written is the item
  return queuedItemsOf(written)[0]!
}

/** Marks a queued item started; one started already stays as it is. */
export function startQueued(context: RecordingContext, item: QueuedItem): void {
  if (item.startedAt === undefined) {
    appendEvents(context.mainCheckout, [{ type: 'started', by: context.by, queued: item.handle }], {
      check: requireWaiting(item),
    })
  }
}

/**
 * Ties a queued item to the open work or task `name` names: that one stands for it from now on, and closes it.
 *
 * @throws When it names none that is open, or several.
 */
export function tieQueued(context: RecordingContext, item: QueuedItem, name: string): WorkOrTask {
  const became = requireOneOpenWorkOrTask(context.events, name)
  const tie = { type: 'started', by: context.by, queued: item.handle, ...ownerField(became) } as const
  appendEvents(context.mainCheckout, [tie], {
    check: (held) => {
      requireWaiting(item)(held)
      requireOneOpenWorkOrTask(held, became.handle)
    },
  })
  return became
}

/** Drops the queued item `name` names: it will not be done. */
export function dropQueued(context: RecordingContext, name: string): QueuedItem {
  const item = requireOneWaiting(context.events, name)
  appendEvents(context.mainCheckout, [{ type: 'settled', by: context.by, event: item.id, how: 'dropped' }], {
    check: requireWaiting(item),
  })
  return item
}

function requireWaiting(item: QueuedItem): (held: readonly WrittenEvent[]) => void {
  return (held) => {
    requireOneWaiting(held, item.handle)
  }
}

// The queued item a word names; one that became a work or a task is none. Throws
// when it names none, or several
function requireOneWaiting(events: readonly WrittenEvent[], name: string): QueuedItem {
  return requireOneOpen(waitingQueuedItems(events), name, {
    them: 'queued items',
    unnamed: 'no name is given',
    none: 'nothing is queued: yarn work queue --title "<short title>" --start "<the words that start it>"',
  })
}
