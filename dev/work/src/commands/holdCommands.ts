import type { Hold } from '../works/holds'
import type { NewEvent } from '../events/writtenEvent'
import type { RecordingContext } from './recordingContext'
import type { WorkOrTask } from '../works/workOrTask'
import type { WrittenEvent } from '../events/writtenEvent'
import { appendEvents } from '../database/eventsTable'
import { holdOf } from '../works/holds'
import { holdProblem } from '../works/holds'
import { requireOneOpenWorkOrTask } from '../works/requireOneOpenWorkOrTask'

/**
 * Holds the open work or task `name` names; one held already waits for what is said now.
 *
 * @throws When it names none that is open, or several, or the hold would never come due as asked.
 */
export function holdWorkOrTask(
  context: RecordingContext,
  name: string,
  asked: Pick<Hold, 'until' | 'starts'>
): WorkOrTask {
  const problem = holdProblem(asked)
  if (problem) {
    throw new Error(problem)
  }
  const item = requireOneOpenWorkOrTask(context.events, name)
  const event: NewEvent = {
    type: 'held',
    by: context.by,
    ...ownerField(item),
    until: asked.until,
    starts: asked.starts,
  }
  appendEvents(context.mainCheckout, [event], {
    check: (held) => {
      requireOneOpenWorkOrTask(held, item.handle)
    },
  })
  return item
}

/**
 * Ends the hold of the open work or task `item`.
 *
 * @throws When it is not held, or not open.
 */
export function startHeld(context: RecordingContext, item: WorkOrTask): void {
  appendEvents(context.mainCheckout, [{ type: 'started', by: context.by, ...ownerField(item) }], {
    check: (held) => {
      requireHeld(held, item.handle)
    },
  })
}

/**
 * The open work or task `handle` names, and its hold.
 *
 * @throws When it is not held, or not open.
 */
export function requireHeld(
  events: readonly WrittenEvent[],
  handle: string
): { readonly item: WorkOrTask; readonly hold: Hold } {
  const item = requireOneOpenWorkOrTask(events, handle)
  const hold = holdOf(events, item.handle)
  if (!hold) {
    throw new Error(`${item.handle} is not on hold`)
  }
  return { item, hold }
}

/** The field that ties an event to the work or task it is of. */
export function ownerField(item: WorkOrTask): { readonly work: string } | { readonly task: string } {
  return item.kind === 'work' ? { work: item.handle } : { task: item.handle }
}
