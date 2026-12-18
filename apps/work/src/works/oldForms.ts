/**
 * The one place that reads what was written before a work's tasks became subtasks (2026-12-18): old events, commit
 * lines, roles and plan heads, each read as the new form. It goes, with `OldFieldsOf`'s old fields
 * (../events/writtenEvent.ts), once no work in the week the site shows holds an old form.
 */
import type { Commit } from './commits'
import type { DefinedSubtask } from './workDefinition'
import type { DefinitionReading } from './workDefinition'
import type { WorkDefinition } from './workDefinition'
import type { WrittenEvent } from '../events/writtenEvent'
import { isObject } from '@bemoje/is/isObject'
import { linesOutsideFences } from './definitionLines'

/** The later subtasks an old commit line or `task-done` named by a word. */
const OLD_STEPS = ['review', 'tests'] as const
export type OldStep = (typeof OLD_STEPS)[number]

/** The word before a subtask's number in old texts, as `holdsUp` of an old question says it: `task 3`. */
export const OLD_SUBTASK_WORD = 'tasks?'

const OLD_SUBTASK_LINE_PATTERN = /^Task: (\d+|none|review|tests)$/i
const OLD_ROLE_PATTERN = /^task-(\d+)$/
const OLD_SEVERAL_ROLE_PATTERN = /^tasks-\d+-\d+$/
const OLD_HEADING_PATTERN = /^### Task (\d+): (.*?)\s*$/
const OLD_BLANK_HEADING = '### Task 1: <title> (<model>)'
const MODEL_IN_PARENTHESES_PATTERN = /\(\s*([a-z][\w.-]*)\s*(?:,[^()]*)?\)$/
const TITLE_BEFORE_PARENTHESES_PATTERN = /^(.*?)\s*(?:\([^()]*\))?$/

/**
 * A stored event's body as the code reads it now: a `task-done` is a `subtask-done` and its `task` its `subtask`; a
 * `commit-placed`'s `task` is its `subtask`; a question asking the owner's yes to a plan, which is asked no more, is a
 * plain question. Any other as it is.
 */
export function eventInNewForm(body: unknown): unknown {
  if (!isObject(body)) {
    return body
  }
  if (body.type === 'task-done' || (body.type === 'commit-placed' && body.task !== undefined)) {
    const { task, ...rest } = body
    const type = body.type === 'task-done' ? 'subtask-done' : body.type
    return { ...rest, type, ...(task === undefined ? {} : { subtask: task }) }
  }
  if (body.type === 'awaiting-owner' && body.approval === 'plan') {
    const { approval: _approval, ...rest } = body
    return rest
  }
  return body
}

/**
 * What the last whole line `Task: N|none|review|tests` of a work's commit names; none when it has no such line. Read
 * only of a commit with a `Work:` line and no `Subtask:` line: a task's line `Task: t-<n>-<slug>` is never one.
 */
export function oldSubtaskLineOf(body: string): number | 'none' | OldStep | undefined {
  let named: number | 'none' | OldStep | undefined
  for (const line of body.split(/\r?\n/)) {
    const value = OLD_SUBTASK_LINE_PATTERN.exec(line.trim())?.[1]?.toLowerCase()
    if (value !== undefined) {
      named = /^\d+$/.test(value) ? Number(value) : wordOf(value)
    }
  }
  return named
}

/** The word of an old line that is no number. */
function wordOf(value: string): 'none' | OldStep | undefined {
  return value === 'none'
    ? 'none'
    : OLD_STEPS.find((step) => {
        return step === value
      })
}

/**
 * A work's commits, and the events with its `subtask-done`s, each old word of a commit's line or of one of them
 * (`review`, `tests`) made the number of the subtask it names by the work's definition; one its definition has no such
 * subtask for is left as it is.
 */
export function withOldStepsNumbered(
  evidence: {
    readonly handle: string
    readonly commits: readonly Commit[]
    readonly events: readonly WrittenEvent[]
  },
  definition: WorkDefinition | undefined
): { readonly commits: Commit[]; readonly events: WrittenEvent[] } {
  const commits = evidence.commits.map((commit) => {
    const { oldStep, ...rest } = commit
    const n = oldStep === undefined ? undefined : subtaskOfOldStep(oldStep, definition)
    return n === undefined ? commit : { ...rest, subtask: n }
  })
  const events = evidence.events.map((event) => {
    if (event.type !== 'subtask-done' || event.work !== evidence.handle || event.subtask !== undefined) {
      return event
    }
    const n = event.step === undefined ? undefined : subtaskOfOldStep(event.step, definition)
    return n === undefined ? event : { ...event, subtask: n }
  })
  return { commits, events }
}

/** The number of the first subtask of the kind an old word names: `review` the review, `tests` the tests. */
function subtaskOfOldStep(step: OldStep, definition: WorkDefinition | undefined): number | undefined {
  return definition?.subtasks.find((subtask) => {
    return subtask.kind === step
  })?.n
}

/** The subtask an old role names (`task-N`, `review`, `tests`), or `several` for `tasks-N-M`; none for another role. */
export function oldRoleSubtask(
  role: string,
  definition: WorkDefinition | undefined
): number | 'several' | undefined {
  const n = OLD_ROLE_PATTERN.exec(role)?.[1]
  if (n !== undefined) {
    return Number(n)
  }
  if (OLD_SEVERAL_ROLE_PATTERN.test(role)) {
    return 'several'
  }
  return role === 'review' || role === 'tests' ? subtaskOfOldStep(role, definition) : undefined
}

/**
 * The definition an old plan's head gives, as it was read when it was written, with no rule of the new order: a build
 * for each `### Task N: <title> (<model>, ...)`, then the Claude review when `- Claude review: yes`, the owner review
 * when `- Owner review: yes`, the tests, and a `yarn prepush`, numbered on from the last build.
 *
 * @param own - The builds that were its own (an old `work-opened`'s `tasks`); all when none are said.
 */
export function readOldDefinition(plan: string, own: readonly number[] | undefined): DefinitionReading {
  const lines = linesOutsideFences(plan)
  const builds = oldBuildsOf(lines).filter((build) => {
    return !own?.length || own.includes(build.n)
  })
  const last = builds.at(-1)?.n
  if (last === undefined) {
    return { problems: [`no subtask: "${OLD_BLANK_HEADING}"`] }
  }
  const later: Omit<DefinedSubtask, 'n'>[] = [
    ...(saysYes(lines, 'Claude') ? [{ title: 'Claude review', kind: 'review' } as const] : []),
    ...(saysYes(lines, 'Owner') ? [{ title: 'Owner review', kind: 'owner-review' } as const] : []),
    { title: 'Tests', kind: 'tests' },
    { title: 'Gate', kind: 'gate', gate: 'prepush' },
  ]
  const numbered = later.map((subtask, i) => {
    return { n: last + 1 + i, ...subtask }
  })
  return { definition: { subtasks: [...builds, ...numbered] } }
}

/** The builds of an old plan's lines: each `### Task N:` line but the blank one, with its model when it names one. */
function oldBuildsOf(lines: readonly string[]): DefinedSubtask[] {
  return lines.flatMap((line) => {
    const heading = OLD_HEADING_PATTERN.exec(line)
    if (!heading || line.trim() === OLD_BLANK_HEADING) {
      return []
    }
    const rest = heading[2] ?? ''
    const model = MODEL_IN_PARENTHESES_PATTERN.exec(rest)?.[1]
    const title = TITLE_BEFORE_PARENTHESES_PATTERN.exec(rest)?.[1] ?? rest
    return [{ n: Number(heading[1]), title, kind: 'build', ...(model ? { model } : {}) }]
  })
}

/** Whether the first line `- <who> review: ...` of an old plan says yes. */
function saysYes(lines: readonly string[], who: 'Claude' | 'Owner'): boolean {
  const pattern = new RegExp(`^- ${who} review:\\s*(.*?)\\s*$`, 'i')
  const said = lines
    .map((line) => {
      return pattern.exec(line)?.[1]
    })
    .find((value) => {
      return value !== undefined
    })
  return said?.toLowerCase() === 'yes'
}
