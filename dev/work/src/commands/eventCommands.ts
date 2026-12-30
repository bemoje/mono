/**
 * `yarn work event <type>`: a command for each type of event, its options made from the one table of the types and
 * their fields (`EVENT_FIELDS`), so a field added there is an option here.
 */
import type { Command } from '@bemoje/cli/Command'
import { EVENT_FIELDS } from '../events/eventFields'
import type { EventField } from '../events/eventFields'
import type { NewEvent } from '../events/writtenEvent'
import type { WorkStatus } from '../status/gatherStatus'
import type { RunGit } from '../git/runGit'
import { SHORT_SHA_LENGTH } from '../works/commits'
import { SITUATION_OF_EVENT_TYPE } from '../laws/lawReminders'
import type { RecordingContext } from './recordingContext'
import type { WrittenEvent } from '../events/writtenEvent'
import type { EventType } from '../events/writtenEvent'
import { appendEvents } from '../database/eventsTable'
import { checkedEvent } from '../events/eventFields'
import { gatherStatus } from '../status/gatherStatus'
import { lawsHoldingIn } from '../laws/lawReminders'
import { openMatters } from '../events/openMatters'
import { requireOneOpenTask } from '../tasks/tasks'
import { requireOneOpenWork } from '../works/works'
import { tasksOf } from '../tasks/tasks'
import { worksOf } from '../works/works'
import { refreshStatusAndPrintAttention } from './statusAfterCommand'
import { findQuestion } from '../events/questions'
import { isQuestion } from '../events/questions'
import type { Question } from '../events/questions'
import { questionNumberOfName } from '../events/questions'
import { readLawBook } from '../laws/lawBookFile'
import { runGit } from '../git/runGit'
import { toError } from '@bemoje/fn/toError'
import { wholeNumberOfOption } from './wholeNumberOption'
import { recordingContextIn } from './recordingContext'
import { keysOf } from '@bemoje/iter/keysOf'
import { isSiteRunning } from '../server/isSiteRunning'
import { ownerPromptLine } from './ownerPromptLine'

/** What each type of event is for, as its command's summary. */
const SUMMARY_OF_TYPE: Readonly<Record<EventType, string>> = {
  'session-started': 'A session started (the SessionStart hook records it).',
  'work-opened': 'A work was opened (yarn work open records it).',
  'task-opened': 'A task was opened (yarn work task, or the dispatch hook for an agent of no work, records it).',
  'work-closed': 'A work ended (yarn work close records it).',
  'task-closed': 'A task ended (yarn work close records it).',
  'agent-dispatched': 'A sub agent was started (a hook records it).',
  'agent-joined': "A sub agent's ID, tied to the work or task it is of (a hook records it).",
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
  'decision': 'What was decided for one work at one time: not final, and not a rule.',
  'note': 'A fact from the conversation that no committed file holds.',
  'subtask-done': 'A subtask of a work (--work) finished with no commit that names it, and why.',
  'commit-placed':
    'A commit of a work (--work), no merge, with no Subtask: line carries --subtask, or no subtask when none is given.',
  'gate-passed': 'A gate passed (yarn work gate-passed records it, run by the gate itself).',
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
  law: 'The number of the law.',
  missing: 'What could not be shown.',
  done: 'What was done about it.',
  where: 'Where it is: a file, a command, a part of the repo.',
  on: 'What it waits on.',
  subtask: 'The number of a subtask of the definition of the work.',
  commit: `A commit of the work: its sha, or the first ${SHORT_SHA_LENGTH} or more characters of it.`,
}

/**
 * The fields no option of their own gives: a question's number is given when the event is written, the work by
 * --work and the task by --task, and an approval only `yarn work` asks for.
 */
const FIELDS_WITHOUT_OPTION: ReadonlySet<string> = new Set(['q', 'work', 'task', 'approval'])
/**
 * The types only their own writer records, with what it knows: no command records one by hand. A work or task opened
 * or closed by hand would have no number taken, or its folder not moved.
 */
const TYPES_NOT_BY_HAND: ReadonlySet<EventType> = new Set([
  'gate-passed',
  'work-opened',
  'work-closed',
  'task-opened',
  'task-closed',
])

const kebabCase = (field: string) => {
  return field.replaceAll(/[A-Z]/g, (letter) => {
    return `-${letter.toLowerCase()}`
  })
}

/** The value part of a field's option: `<text>` for a required one, `[texts...]` for an optional list. */
function optionValueUsage(field: EventField): string {
  const isList = field.kind === 'texts' || field.kind === 'numbers'
  const word = `${field.kind}${isList ? '...' : ''}`
  return field.required ? `<${word}>` : `[${word}]`
}

/** The id of the event `--event` names: a question's when it is given by its number, else the word itself. */
function eventIdNamedBy(value: string, events: readonly WrittenEvent[]): string {
  const number = questionNumberOfName(value)
  if (number === undefined) {
    return value
  }
  const asked = findQuestion(events, number)
  if (!asked) {
    throw new Error(`--event ${value}: no question has that number`)
  }
  return asked.event.id
}

/**
 * The name `--of` gives a question, `Q<n>`. Only a question (`awaiting-owner`) that is there may be named: a rewording
 * of another would say nothing anew.
 */
function questionNameOf(value: string, events: readonly WrittenEvent[]): string {
  const number = questionNumberOfName(value)
  if (number === undefined || findQuestion(events, number)?.event.type !== 'awaiting-owner') {
    throw new Error(`--of ${value}: no question (awaiting-owner) has that number`)
  }
  return `Q${number}`
}

/** A field's value as the event holds it, from what its option gave. */
function valueOfField(
  name: { readonly type: EventType; readonly field: string },
  spec: EventField,
  given: { readonly value: unknown; readonly events: readonly WrittenEvent[] }
): unknown {
  const flag = kebabCase(name.field)
  const { value, events } = given
  const list: readonly unknown[] = Array.isArray(value) ? value : [value]
  if (spec.kind === 'number') {
    return wholeNumberOfOption(flag, value)
  }
  if (spec.kind === 'numbers') {
    return list.map((one) => {
      return wholeNumberOfOption(flag, one)
    })
  }
  if (spec.kind === 'texts') {
    return list.map(String)
  }
  if (name.type === 'settled' && name.field === 'event') {
    return eventIdNamedBy(String(value), events)
  }
  if (name.type === 'question-reworded' && name.field === 'of') {
    return questionNameOf(String(value), events)
  }
  return value
}

/** A subtask or a commit that is none of its work as the status sees it: `checkedOnWork` says the event's type. */
class WorkCheckProblem extends Error {}

/** Throws unless `subtask` is one of the work's subtasks. */
function requireSubtaskOfWork(status: WorkStatus, subtask: number): void {
  const numbers = status.subtasks.map((one) => {
    return one.n
  })
  if (!numbers.includes(subtask)) {
    throw new WorkCheckProblem(
      `subtask ${subtask} is no subtask of ${status.work.handle} (${numbers.join(', ') || 'it has no definition'})`
    )
  }
}

/** The characters of a whole sha. */
const FULL_SHA_LENGTH = 40
/** A sha, or its first `SHORT_SHA_LENGTH` or more characters. */
const SHA_PREFIX_PATTERN = new RegExp(`^[\\da-f]{${SHORT_SHA_LENGTH},${FULL_SHA_LENGTH}}$`, 'i')

/** The whole sha of the commit of the work that `commit` begins, when its message has no `Subtask:` line. */
function fullShaOfWorkCommit(status: WorkStatus, commit: string): string {
  const { handle } = status.work
  if (!SHA_PREFIX_PATTERN.test(commit)) {
    throw new WorkCheckProblem(`commit ${commit} is not a sha or its first ${SHORT_SHA_LENGTH} or more characters`)
  }
  const named = status.commits.filter((one) => {
    return one.sha.startsWith(commit.toLowerCase())
  })
  const [found] = named
  if (!found) {
    throw new WorkCheckProblem(
      `commit ${commit} is no commit of ${handle}: none whose message has the line Work: ${handle}`
    )
  }
  if (named.length > 1) {
    throw new WorkCheckProblem(`commit ${commit} begins more than one commit of ${handle}: give more of it`)
  }
  if (found.merge) {
    throw new WorkCheckProblem(`commit ${commit} is a merge: it is of no subtask`)
  }
  if (found.subtask !== undefined && !found.placed) {
    throw new WorkCheckProblem(`commit ${commit} has a Subtask: line of its own`)
  }
  return found.sha
}

/** Throws unless `subtask` is one a `subtask-done` may mark: not done yet, and done by a sub agent. */
function requireSubtaskToMark(status: WorkStatus, subtask: number): void {
  const marked = status.subtasks.find((one) => {
    return one.n === subtask
  })
  if (marked?.state === 'done') {
    throw new WorkCheckProblem(`subtask ${subtask} of ${status.work.handle} is done already`)
  }
  if (marked?.kind === 'owner-review') {
    throw new WorkCheckProblem(`subtask ${subtask} is the owner's review: it is done by the owner's yes`)
  }
  if (marked?.kind === 'gate') {
    throw new WorkCheckProblem(`subtask ${subtask} is a gate: it is done by a pass of the gate`)
  }
}

/**
 * A `subtask-done` or `commit-placed` checked against its work as the status sees it: a subtask of its definition not
 * done yet, a commit of it that is no merge and has no `Subtask:` line, given then by its whole sha. Any other event as
 * it is.
 */
function checkedOnWork(event: NewEvent, mainCheckout: string, run: RunGit): NewEvent {
  if (event.type !== 'subtask-done' && event.type !== 'commit-placed') {
    return event
  }
  // No laws: they decide nothing of a work's subtasks and commits, and a broken law book does not stop this
  const status = gatherStatus(mainCheckout, { run, laws: [] }).works.find((one) => {
    return one.work.handle === event.work
  })
  if (!status) {
    throw new Error(`${event.type}: ${event.work} is no work`)
  }
  try {
    if (event.subtask !== undefined) {
      requireSubtaskOfWork(status, event.subtask)
    }
    if (event.type === 'commit-placed') {
      return { ...event, commit: fullShaOfWorkCommit(status, event.commit) }
    }
    requireSubtaskToMark(status, event.subtask)
    return event
  } catch (error) {
    if (error instanceof WorkCheckProblem) {
      throw new TypeError(`${event.type}: ${error.message}`, { cause: error })
    }
    throw toError(error)
  }
}

/**
 * The event the options of `yarn work event <type>` ask for: one option a field of the type, named as the field,
 * with `--work` (an open work, by any of its names), `--task` (an open task, likewise) and `--agent`.
 *
 * @throws {Error} When a value is of the wrong kind, a required field is missing, `--work` names no open work or
 *   `--task` no open task, both are given, or a subtask or a commit is none of its work (`checkedOnWork`).
 */
export function eventOfOptions(
  asked: { readonly type: EventType; readonly options: Readonly<Record<string, unknown>> },
  context: RecordingContext,
  run: RunGit = runGit
): NewEvent {
  const { type, options } = asked
  const work =
    typeof options.work === 'string' ? requireOneOpenWork(worksOf(context.events), options.work).handle : undefined
  const task =
    typeof options.task === 'string' ? requireOneOpenTask(tasksOf(context.events), options.task).handle : undefined
  const event: Record<string, unknown> = {
    type,
    by: context.by,
    ...(work ? { work } : {}),
    ...(task ? { task } : {}),
    ...(typeof options.agent === 'string' ? { agent: options.agent } : {}),
  }
  for (const [field, spec] of Object.entries(EVENT_FIELDS[type])) {
    const value = options[field]
    // A list option that was not given is an empty list
    const isEmptyList = Array.isArray(value) && value.length === 0
    const isGiven = value !== undefined && value !== false && !isEmptyList && !FIELDS_WITHOUT_OPTION.has(field)
    if (isGiven) {
      event[field] = valueOfField({ type, field }, spec, { value, events: context.events })
    }
  }
  return checkedOnWork(checkedEvent(event), context.mainCheckout, run)
}

/** Whether the events leave a question (`awaiting-owner`) waiting on the owner: the status's list of them. */
function isOwnerWaiting(events: readonly WrittenEvent[]): boolean {
  return openMatters(events, []).some((one) => {
    return one.type === 'awaiting-owner'
  })
}

/**
 * Records the event, and gives the lines to print: its id, with `Q<n>` for a question, then for a question how to
 * prompt the owner (`ownerPromptLine`), then the laws of its situation.
 */
async function recordEvent(context: RecordingContext, event: NewEvent): Promise<string[]> {
  // One event was given, so one is written
  const written = appendEvents(context.mainCheckout, [event])[0]!
  const number = 'q' in written ? written.q : undefined
  const prompt = isQuestion(written) ? await promptLineFor(context, written) : undefined
  const when = SITUATION_OF_EVENT_TYPE[written.type]
  const laws = when ? lawsHoldingIn(when, readLawBook(context.mainCheckout)) : ''
  return [
    `${written.id}${number === undefined ? '' : ` Q${number}`}`,
    ...(prompt ? [prompt] : []),
    ...(laws ? [laws] : []),
  ]
}

/** `ownerPromptLine` of a question just written, `context` holding the events from before it. */
async function promptLineFor(context: RecordingContext, { type, q }: Question): Promise<string | undefined> {
  const isFirstWaiting = !isOwnerWaiting(context.events)
  const isRunning = await isSiteRunning(context.mainCheckout)
  // A written question has its number
  return ownerPromptLine({ type, q: Number(q), isFirstWaiting, isSiteRunning: isRunning })
}

/** The command of one type of event, as `addCommand` takes it after the type's name. */
function commandOfEventType(type: EventType) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- the options are made from a table, so no type follows them
  return (cmd: Command<[], any, any>) => {
    cmd
      .setSummary(SUMMARY_OF_TYPE[type])
      .addOption('--work [work]', { description: 'The open work it belongs to, by any of its names.' })
      .addOption('--task [task]', { description: 'The open task it belongs to, by any of its names.' })
      .addOption('--agent [id]', { description: 'The sub agent it is about, by its ID as Claude Code gives it.' })
    for (const [field, spec] of Object.entries(EVENT_FIELDS[type])) {
      if (!FIELDS_WITHOUT_OPTION.has(field)) {
        cmd.addOption(`--${kebabCase(field)} ${optionValueUsage(spec)}`, {
          description: HELP_OF_FIELD[field] ?? field,
          ...(spec.values ? { choices: [...spec.values] } : {}),
        })
      }
    }
    return cmd.setAction(async (options: Record<string, unknown>) => {
      const context = recordingContextIn()
      for (const line of await recordEvent(context, eventOfOptions({ type, options }, context))) {
        console.log(line)
      }
      await refreshStatusAndPrintAttention(context.mainCheckout)
    })
  }
}

/** Adds a command for each type of event to the `event` command. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- as commandOfEventType
export function addEventCommands(cmd: Command<[], any, any>) {
  for (const type of keysOf(EVENT_FIELDS)) {
    if (!TYPES_NOT_BY_HAND.has(type)) {
      cmd.addCommand(type, commandOfEventType(type))
    }
  }
  return cmd.setSummary(
    'Record an event of the work by hand: a command for each type, an option for each of its fields.'
  )
}
