import type { Command } from '@bemoje/cli/Command'
import { EVENT_FIELDS } from '../events/eventFields'
import { QUESTION_OPTIONS_MAX } from '../events/eventFields'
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
import { requireOneOpenTask } from '../tasks/tasks'
import { requireOneOpenWork } from '../works/works'
import { tasksOf } from '../tasks/tasks'
import { worksOf } from '../works/works'
import { refreshStatusAndPrintAttention } from './statusAfterCommand'
import { findQuestion } from '../events/questions'
import { isQuestion } from '../events/questions'
import { questionNumberOfName } from '../events/questions'
import { readLawBook } from '../laws/lawBookFile'
import { runGit } from '../git/runGit'
import { toError } from '@bemoje/fn/toError'
import { wholeNumberOfOption } from './wholeNumberOption'
import { recordingContextIn } from './recordingContext'
import { keysOf } from '@bemoje/iter/keysOf'
import { ownerPromptText } from './ownerPromptText'

const SUMMARY_OF_TYPE: Readonly<Record<EventType, string>> = {
  'session-started': 'A session started (the SessionStart hook records it).',
  'work-opened': 'A work was opened (yarn work open records it).',
  'task-opened': 'A task was opened. None is any more.',
  'work-landed': 'A work is in the dev of the origin (yarn work land records it).',
  'work-closed': 'A work ended (yarn work close records it).',
  'task-closed': 'A task ended (yarn work close records it).',
  'agent-dispatched': 'A sub agent was started (a hook records it).',
  'agent-joined': "A sub agent's ID, tied to the work or task it is of (a hook records it).",
  'agent-reported': 'What a sub agent did, and what is still needed from it (a hook records its last message).',
  'awaiting-owner': "A question or decision that is the owner's. It gets its number, Q<n>.",
  'question-reworded': 'A question said anew, in part or in whole, keeping its number.',
  'deferred': 'Something the owner put off, and until what.',
  'held': 'A work or a task waits, until what (yarn work hold records it).',
  'queued': 'A thing to do later that has no spec yet (yarn work queue records it).',
  'start-asked': 'The owner asked on the site to start what is held or queued (the site records it).',
  'started': 'A held work or task, or a queued item, was started (yarn work start records it).',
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

// A field not named here is described by its name alone
const HELP_OF_FIELD: Readonly<Record<string, string>> = {
  question: 'One line that reads cold, with no news of the moment in it: the news goes in --why.',
  options: `What each option means, one line each, the recommended first; at most ${QUESTION_OPTIONS_MAX}.`,
  says: 'What the owner types for each option, a word or two, in the order of --options.',
  pick: "Claude's recommendation and its reason: a question always has one, its option first in --options.",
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

// A question's number is given when the event is written, the work by --work
// and the task by --task, and an approval only the tool itself asks for
const FIELDS_WITHOUT_OPTION: ReadonlySet<string> = new Set(['q', 'work', 'task', 'approval'])
// The types only their own writer records, with what it knows. A work or task
// opened, closed or queued by hand would have no number taken, or its directory
// not moved.
const TYPES_NOT_BY_HAND: ReadonlySet<EventType> = new Set([
  'gate-passed',
  'work-opened',
  'work-closed',
  'work-landed',
  'task-opened',
  'task-closed',
  'held',
  'queued',
  'start-asked',
  'started',
])

// Its message leaves out the event's type, which is added where it is caught
class WorkCheckProblem extends Error {}

const FULL_SHA_LENGTH = 40
const SHA_PREFIX_PATTERN = new RegExp(`^[\\da-f]{${SHORT_SHA_LENGTH},${FULL_SHA_LENGTH}}$`, 'i')

/**
 * The event that the options of an event command ask for: one option a field of the type, named as the field,
 * with `--work` (an open work, by any of its names), `--task` (an open task, likewise) and `--agent`.
 *
 * @throws When a value is of the wrong kind, a required field is missing, `--work` names no open work or
 *   `--task` no open task, both are given, or a subtask or a commit is none of its work.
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

function kebabCase(field: string) {
  return field.replaceAll(/[A-Z]/g, (letter) => {
    return `-${letter.toLowerCase()}`
  })
}

// A question may be named by its number, any event by its id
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

// Only a question for the owner that is there may be named: a rewording of
// anything else would say nothing anew
function questionNameOf(value: string, events: readonly WrittenEvent[]): string {
  const number = questionNumberOfName(value)
  if (number === undefined || findQuestion(events, number)?.event.type !== 'awaiting-owner') {
    throw new Error(`--of ${value}: no question (awaiting-owner) has that number`)
  }
  return `Q${number}`
}

// An event that marks a subtask done or places a commit, no merge, is checked
// against its work as the status sees it, and the commit is then given by its
// whole sha. Any other event is given as it is.
function checkedOnWork(event: NewEvent, mainCheckout: string, run: RunGit): NewEvent {
  if (event.type !== 'subtask-done' && event.type !== 'commit-placed') {
    return event
  }
  // No laws: they decide nothing of a work's subtasks and commits, and a broken
  // law book does not stop this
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

// Only a subtask that a sub agent does, not done yet, may be marked done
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
 * Adds a command for each type of event, its options made from the one table of the types and their fields, so that a
 * field added to that table is an option of the command.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- the options are made from a table, so no type follows them
export function addEventCommands(cmd: Command<[], any, any>): Command<[], any, any> {
  for (const type of keysOf(EVENT_FIELDS)) {
    if (!TYPES_NOT_BY_HAND.has(type)) {
      cmd.addCommand(type, commandOfEventType(type))
    }
  }
  return cmd.setSummary(
    'Record an event of the work by hand: a command for each type, an option for each of its fields.'
  )
}

function commandOfEventType(type: EventType) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- as above
  return (cmd: Command<[], any, any>) => {
    cmd
      .setSummary(SUMMARY_OF_TYPE[type])
      .addOption('--work [work]', { description: 'The open work it belongs to, by any of its names.' })
      .addOption('--task [task]', { description: 'The open task it belongs to, by any of its names.' })
      .addOption('--agent [id]', { description: 'The sub agent it is about, by its ID as Claude Code gives it.' })
    for (const [field, spec] of Object.entries(EVENT_FIELDS[type])) {
      if (!FIELDS_WITHOUT_OPTION.has(field)) {
        const isNumber = spec.kind === 'number' || spec.kind === 'numbers'
        // what a field takes is known at run time: the cast picks an overload
        cmd.addOption(`--${kebabCase(field)} ${optionValueUsage(spec)}` as `--${string} [${string}]`, {
          type: isNumber ? 'number' : 'string',
          description: HELP_OF_FIELD[field] ?? field,
          ...(spec.values ? { choices: [...spec.values] } : {}),
        })
      }
    }
    return cmd.setAction((options: Readonly<Record<string, unknown>>) => {
      const context = recordingContextIn()
      for (const line of recordEvent(context, eventOfOptions({ type, options }, context))) {
        console.log(line)
      }
      refreshStatusAndPrintAttention(context.mainCheckout)
    })
  }
}

// Such as <text> for a required one, [texts...] for an optional list
function optionValueUsage(field: EventField): string {
  const isList = field.kind === 'texts' || field.kind === 'numbers'
  const word = `${field.kind}${isList ? '...' : ''}`
  return field.required ? `<${word}>` : `[${word}]`
}

// Gives the lines to print: the id (with its number for a question), how to
// ask the owner a question, then the laws of the event's situation
function recordEvent(context: RecordingContext, event: NewEvent): string[] {
  // One event was given, so one is written
  const written = appendEvents(context.mainCheckout, [event])[0]!
  const number = 'q' in written ? written.q : undefined
  const prompt = isQuestion(written) ? ownerPromptText(written) : undefined
  const when = SITUATION_OF_EVENT_TYPE[written.type]
  const laws = when ? lawsHoldingIn(when, readLawBook(context.mainCheckout)) : ''
  return [
    `${written.id}${number === undefined ? '' : ` Q${number}`}`,
    ...(prompt ? [prompt] : []),
    ...(laws ? [laws] : []),
  ]
}
