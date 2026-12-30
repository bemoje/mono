/** The questions to the owner (`awaiting-owner`, `law-proposal`): their numbers and names, and how one reads as reworded. */
import { REWORDABLE_FIELDS } from './eventFields'
import type { WrittenEvent } from './writtenEvent'
import type { EventType } from './writtenEvent'

/** A question to the owner. */
export type Question = Extract<WrittenEvent, { readonly type: 'awaiting-owner' | 'law-proposal' }>
type Settled = Extract<WrittenEvent, { readonly type: 'settled' }>
type Asked = Extract<WrittenEvent, { readonly type: 'awaiting-owner' }>
type Rewording = Extract<WrittenEvent, { readonly type: 'question-reworded' }>

/** The types that are questions to the owner, and get a number. */
const QUESTION_TYPES: ReadonlySet<EventType> = new Set(['awaiting-owner', 'law-proposal'])

/** A question's name, `Q12`: a `Q`, in any case, and its number. */
const QUESTION_NAME_PATTERN = /^Q(\d+)$/i

/** The number of a question to the owner, when it has one. */
export function questionNumber(event: WrittenEvent): number | undefined {
  return 'q' in event ? event.q : undefined
}

/** The name of a question to the owner, `Q12`, when it has a number. */
export function questionName(event: WrittenEvent): string | undefined {
  const number = questionNumber(event)
  return number === undefined ? undefined : `Q${number}`
}

/** The number a question's name says (`Q12`, `q12`: 12); none for any other text. */
export function questionNumberOfName(name: string): number | undefined {
  const digits = QUESTION_NAME_PATTERN.exec(name)?.[1]
  return digits === undefined ? undefined : Number(digits)
}

/** Whether an event is a question to the owner that has no number yet: it gets one when it is written. */
export function isUnnumberedQuestion(event: WrittenEvent): boolean {
  return isQuestion(event) && questionNumber(event) === undefined
}

/** Whether an event is a question to the owner. */
export function isQuestion(event: WrittenEvent): event is Question {
  return QUESTION_TYPES.has(event.type)
}

/** The question with the number `number`, and the event that settled it if one did. */
export function findQuestion(
  events: readonly WrittenEvent[],
  number: number
): { event: Question; settled?: Settled } | undefined {
  const event = events.find((one): one is Question => {
    return isQuestion(one) && questionNumber(one) === number
  })
  if (!event) {
    return undefined
  }
  const settled = events.find((one): one is Settled => {
    return one.type === 'settled' && one.event === event.id
  })
  return settled ? { event, settled } : { event }
}

/** What a question asks: an `awaiting-owner`'s question as reworded, a `law-proposal`'s text. */
export function questionTextOf(events: readonly WrittenEvent[], question: Question): string {
  return question.type === 'awaiting-owner' ? questionAsReworded(events, question).question : question.text
}

/** A question as reworded: its own words, with what each `question-reworded` of it said anew laid over them, the newest last. */
export function questionAsReworded<T extends Asked>(events: readonly WrittenEvent[], asked: T): T {
  let reworded: T = asked
  for (const event of events) {
    if (!isRewordingOf(event, asked)) {
      continue
    }
    const said: Record<string, unknown> = {}
    for (const field of REWORDABLE_FIELDS) {
      if (event[field] !== undefined) {
        said[field] = event[field]
      }
    }
    // New options without their words: the old words belong to the old options, and a button would copy a wrong one
    const { says: _old, ...withoutSays } = reworded
    // The cast holds because `says` is optional: a question without it is still one
    const before = event.options !== undefined && event.says === undefined ? (withoutSays as T) : reworded
    reworded = { ...before, ...said }
  }
  return reworded
}

/** The last `question-reworded` of a question, or none. */
export function lastRewording(events: readonly WrittenEvent[], asked: Asked): Rewording | undefined {
  return events.findLast((event) => {
    return isRewordingOf(event, asked)
  })
}

/** Whether an event says a question anew: it names it (`of`) by its name, in any case. */
function isRewordingOf(event: WrittenEvent, asked: Asked): event is Rewording {
  return (
    asked.q !== undefined && event.type === 'question-reworded' && event.of.trim().toLowerCase() === `q${asked.q}`
  )
}
