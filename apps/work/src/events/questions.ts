/** The questions to the owner (`awaiting-owner`, `law-proposal`): their numbers, and how one reads now. */
import { REWORDABLE_FIELDS } from './workEvent'
import type { WorkEvent } from './workEvent'
import type { WorkEventType } from './workEvent'

/** The types that are questions to the owner, and get a number. */
const QUESTION_TYPES: ReadonlySet<WorkEventType> = new Set(['awaiting-owner', 'law-proposal'])

/** The number of a question to the owner, when it has one. */
export function questionNumber(event: WorkEvent): number | undefined {
  return 'q' in event ? event.q : undefined
}

/** Whether an event is a question to the owner that has no number yet: it gets one when it is written. */
export function isUnnumberedQuestion(event: WorkEvent): boolean {
  return QUESTION_TYPES.has(event.type) && questionNumber(event) === undefined
}

/** The question with the number `number`, and the event that settled it if one did. */
export function findQuestion(
  events: readonly WorkEvent[],
  number: number
): { event: WorkEvent; settled?: WorkEvent } | undefined {
  const event = events.find((one) => {
    return QUESTION_TYPES.has(one.type) && questionNumber(one) === number
  })
  if (!event) {
    return undefined
  }
  const settled = events.find((one) => {
    return one.type === 'settled' && one.event === event.id
  })
  return settled ? { event, settled } : { event }
}

/** A question as it reads now: its own words, with what each `question-reworded` of it said anew laid over them, the newest last. */
export function questionAsReworded<T extends WorkEvent & { type: 'awaiting-owner' }>(
  events: readonly WorkEvent[],
  asked: T
): T {
  if (asked.q === undefined) {
    return asked
  }
  const name = `q${asked.q}`
  let now: T = asked
  for (const event of events) {
    if (event.type !== 'question-reworded' || event.of.trim().toLowerCase() !== name) {
      continue
    }
    const said: Record<string, unknown> = {}
    for (const field of REWORDABLE_FIELDS) {
      if (event[field] !== undefined) {
        said[field] = event[field]
      }
    }
    // New options without their words: the old words belong to the old options, and a button would copy a wrong one
    const { says: _old, ...kept } = now
    now = { ...(event.options !== undefined && event.says === undefined ? (kept as T) : now), ...said }
  }
  return now
}
