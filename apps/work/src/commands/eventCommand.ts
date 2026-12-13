/**
 * `yarn work event <type>`: a command for each type of event, its options made from the one table of the types and
 * their fields (`EVENT_FIELDS`), so a field added there is an option here.
 */
import type { Command } from '@bemoje/cli/Command'
import { EVENT_FIELDS } from '../events/workEvents'
import type { EventField } from '../events/workEvents'
import type { NewWorkEvent } from '../events/workEvents'
import { WHEN_OF_EVENT } from '../laws/lawReminders'
import type { WorkContext } from './workContext'
import type { WorkEvent } from '../events/workEvents'
import type { WorkEventType } from '../events/workEvents'
import { appendEvents } from '../events/eventStore'
import { checkedEvent } from '../events/workEvents'
import { endWorkCommand } from './workContext'
import { lawsAt } from '../laws/lawReminders'
import { oneOpenPiece } from '../pieces/pieces'
import { piecesOf } from '../pieces/pieces'
import { questionOf } from '../events/workEvents'
import { readLawBook } from '../laws/lawBookFile'
import { workContext } from './workContext'

/** What each type of event is for, as its command's summary. */
const SUMMARY_OF_TYPE: Readonly<Record<WorkEventType, string>> = {
  'session-started': 'A session started (the SessionStart hook records it).',
  'work-opened': 'A piece of work was opened (yarn work open records it).',
  'work-closed': 'A piece of work ended (yarn work close records it).',
  'agent-dispatched': 'A sub agent was started (a hook records it).',
  'agent-joined': "A sub agent's ID, tied to the piece its brief names (a hook records it).",
  'agent-reported': 'What a sub agent did, and what is still needed from it (a hook records its last message).',
  'awaiting-owner': "A question or decision that is the owner's. It gets its number, Q<n>.",
  'question-reworded': 'A question said anew, in part or in whole, keeping its number.',
  'deferred': 'Something put off, by the owner or by Claude, and until what.',
  'law-proposal': 'A new law, a change of one, or a repeal, for the owner to decide. It gets a number, Q<n>.',
  'law-doubted': "A law's check could not be shown (LAW-1).",
  'law-broken': 'A law was broken.',
  'blocked': 'The work waits on something that is not the owner: a run, another agent, GitHub.',
  'found': 'Something outside the work at hand that someone should look at.',
  'settled': 'A thing to settle is over: a question answered, something deferred done or dropped.',
  'decision': 'What was decided for one piece of work at one time: a thought, not a rule.',
  'order-set': 'The order of the work that remains. It replaces the one before.',
  'note': 'A fact from the conversation that no committed file holds.',
}

/** What a field holds, as its option's description. A field not named here is described by its name alone. */
const HELP_OF_FIELD: Readonly<Record<string, string>> = {
  question: 'One line that reads cold, with no news of the moment in it: the news goes in --why.',
  options: 'What each option means, one line each, the recommended first.',
  says: 'What the owner types for each option, a word or two, in the order of --options.',
  pick: "Claude's recommendation and its reason.",
  kind: 'For a question: decision (a choice) or action (something only the owner can do). For an agent: its kind.',
  why: 'What led to it, with its dates.',
  how: "For a question: an action's steps. For settled: how it ended.",
  holdsUp: 'What is held up or wrong while it is open.',
  of: 'The question, by its number: Q15.',
  event: 'What is settled: a question by its number (Q12), or the id of an event.',
  answer: "The owner's answer, in their words.",
  until: 'Until what: a date first (2026-12-19), or what it waits on.',
  list: 'The items, in order.',
  law: 'The number of the law.',
  missing: 'What could not be shown.',
  done: 'What was done about it.',
  where: 'Where it is: a file, a command, a part of the repo.',
  on: 'What it waits on.',
}

/** The fields no option gives: a question's number is given when the event is written. */
const NOT_OPTIONS: ReadonlySet<string> = new Set(['q'])

const kebabCase = (field: string) => {
  return field.replaceAll(/[A-Z]/g, (letter) => {
    return `-${letter.toLowerCase()}`
  })
}

/** The value part of a field's option: `<text>` for a required one, `[texts...]` for an optional list. */
function usageOfField(field: EventField): string {
  const isList = field.kind === 'texts' || field.kind === 'numbers'
  const word = `${field.kind}${isList ? '...' : ''}`
  return field.required ? `<${word}>` : `[${word}]`
}

/**
 * A whole number an option gave as text.
 *
 * @throws {Error} When it is none: the message names the option.
 */
function wholeNumber(flag: string, value: unknown): number {
  const number = Number(value)
  if (!Number.isInteger(number)) {
    throw new TypeError(`--${flag} is a whole number, not ${String(value)}`)
  }
  return number
}

/** The id of the event `--event` names: a question's when it is given by its number, else the word itself. */
function settledEventId(value: string, events: readonly WorkEvent[]): string {
  if (!/^Q\d+$/i.test(value)) {
    return value
  }
  const asked = questionOf(events, Number(value.slice(1)))
  if (!asked) {
    throw new Error(`--event ${value}: no question has that number`)
  }
  return asked.event.id
}

/** `--of` as the number of a question there is: a question no rewording can reach would be said anew nowhere. */
function rewordedQuestion(value: string, events: readonly WorkEvent[]): string {
  const number = /^Q\d+$/i.test(value) ? Number(value.slice(1)) : undefined
  if (number === undefined || questionOf(events, number)?.event.type !== 'awaiting-owner') {
    throw new Error(`--of ${value}: no question (awaiting-owner) has that number`)
  }
  return `Q${number}`
}

/** A field's value as the event holds it, from what its option gave. */
function valueOfField(
  name: { readonly type: WorkEventType; readonly field: string },
  spec: EventField,
  given: { readonly value: unknown; readonly events: readonly WorkEvent[] }
): unknown {
  const flag = kebabCase(name.field)
  const { value, events } = given
  const list = Array.isArray(value) ? (value as unknown[]) : [value]
  if (spec.kind === 'number') {
    return wholeNumber(flag, value)
  }
  if (spec.kind === 'numbers') {
    return list.map((one) => {
      return wholeNumber(flag, one)
    })
  }
  if (spec.kind === 'texts') {
    return list.map(String)
  }
  if (name.type === 'settled' && name.field === 'event') {
    return settledEventId(String(value), events)
  }
  if (name.type === 'question-reworded' && name.field === 'of') {
    return rewordedQuestion(String(value), events)
  }
  return value
}

/**
 * The event the options of `yarn work event <type>` ask for: one option a field of the type, named as the field,
 * with `--work` (an open piece, by any of its names) and `--agent`.
 *
 * @throws {Error} When a value is of the wrong kind, a required field is missing, or `--work` names no open piece.
 *
 * @public For eventCommand.test.ts, now an `it.todo` (body in 5720df5b). Take the tag out when that test is back.
 */
export function eventOfOptions(
  type: WorkEventType,
  opts: Readonly<Record<string, unknown>>,
  context: WorkContext
): NewWorkEvent {
  const work = typeof opts.work === 'string' ? oneOpenPiece(piecesOf(context.events), opts.work).handle : undefined
  const event: Record<string, unknown> = {
    type,
    by: context.by,
    ...(work ? { work } : {}),
    ...(typeof opts.agent === 'string' ? { agent: opts.agent } : {}),
  }
  for (const [field, spec] of Object.entries(EVENT_FIELDS[type])) {
    const value = opts[field]
    // A list option that was not given is an empty list
    const isEmptyList = Array.isArray(value) && value.length === 0
    const isGiven = value !== undefined && value !== false && !isEmptyList && !NOT_OPTIONS.has(field)
    if (isGiven) {
      event[field] = valueOfField({ type, field }, spec, { value, events: context.events })
    }
  }
  return checkedEvent(event)
}

/**
 * Records the event, and gives the lines to print: its id, with `Q<n>` for a question, then the laws of its situation.
 *
 * @public For eventCommand.test.ts, now an `it.todo` (body in 5720df5b). Take the tag out when that test is back.
 */
export function recordEvent(context: WorkContext, event: NewWorkEvent): string[] {
  // One event was given, so one is written
  const written = appendEvents(context.main, [event])[0]!
  const number = 'q' in written ? written.q : undefined
  const when = WHEN_OF_EVENT[written.type]
  const laws = when ? lawsAt(when, readLawBook(context.main)) : ''
  return [`${written.id}${number === undefined ? '' : ` Q${number}`}`, ...(laws ? [laws] : [])]
}

/** The command of one type of event, as `addCommand` takes it after the type's name. */
function commandOfEventType(type: WorkEventType) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- the options are made from a table, so no type follows them
  return (cmd: Command<[], any, any>) => {
    cmd
      .setSummary(SUMMARY_OF_TYPE[type])
      .addOption('--work [piece]', { description: 'The open piece of work it belongs to, by any of its names.' })
      .addOption('--agent [id]', { description: 'The sub agent it is about, by its ID as Claude Code gives it.' })
    for (const [field, spec] of Object.entries(EVENT_FIELDS[type])) {
      if (!NOT_OPTIONS.has(field)) {
        cmd.addOption(`--${kebabCase(field)} ${usageOfField(spec)}`, {
          description: HELP_OF_FIELD[field] ?? field,
          ...(spec.values ? { choices: [...spec.values] } : {}),
        })
      }
    }
    return cmd.setAction((opts: Record<string, unknown>) => {
      const context = workContext()
      for (const line of recordEvent(context, eventOfOptions(type, opts, context))) {
        console.log(line)
      }
      for (const line of endWorkCommand(context.main)) {
        console.error(line)
      }
    })
  }
}

/** Adds a command for each type of event to the `event` command. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- as commandOfEventType
export function addEventCommands(cmd: Command<[], any, any>) {
  for (const type of Object.keys(EVENT_FIELDS) as WorkEventType[]) {
    cmd.addCommand(type, commandOfEventType(type))
  }
  return cmd.setSummary(
    'Record an event of the work by hand: a command for each type, an option for each of its fields.'
  )
}
