/**
 * A piece's definition: the head of its plan paper. Two lines may say its reviews, `- Claude review: yes|no` and
 * `- Owner review: yes|no`: a line not there is no; each task's heading says its model, `### Task N: <title> (<model>)`, and from the second
 * task on why it is a task of its own, `(<model>, split: model)` or `(<model>, split: scope)`.
 */
import type { PlanTask } from './planTasks'
import { BLANK_TASK_HEADING } from './planTasks'
import { linesOutsideFences } from './planTasks'
import { planTasks } from './planTasks'

/** Why a task is not part of the one before: another model suits it, or the scope is too large for one sub agent. */
const SPLIT_REASONS = ['model', 'scope'] as const
type SplitReason = (typeof SPLIT_REASONS)[number]

export type DefinedTask = {
  readonly n: number
  /** Its heading's title, without the model. */
  readonly title: string
  readonly model: string
  /** None of the first task. */
  readonly split?: SplitReason
}

export type PieceDefinition = {
  readonly claudeReview: boolean
  readonly ownerReview: boolean
  readonly tasks: readonly DefinedTask[]
}

/** A plan's definition, or what keeps its head from being one. */
export type DefinitionReading = { readonly definition: PieceDefinition } | { readonly problems: readonly string[] }

type Reading<T> = { readonly value: T } | { readonly problem: string }

const MODEL_PATTERN = /^[a-z][\w.-]*$/
/** A title that ends in what is in parentheses. */
const TITLE_AND_PARENTHESES_PATTERN = /^(.*?)\s*\(([^()]*)\)$/
const SPLIT_PATTERN = /^split:\s*(.*)$/

/** The definition the head of a plan's text gives, or every problem of it, each in one line that says the form. */
export function readDefinition(plan: string): DefinitionReading {
  const lines = linesOutsideFences(plan)
  const claudeReview = reviewOf(lines, 'Claude')
  const ownerReview = reviewOf(lines, 'Owner')
  const headings = planTasks(plan)
  const tasks = headings.map(definedTaskOf)
  const numbering = numberingProblem(headings)
  const problems = [
    ...[claudeReview, ownerReview, ...tasks].flatMap((reading) => {
      return 'problem' in reading ? [reading.problem] : []
    }),
    ...(numbering ? [numbering] : []),
  ]
  // The two reviews are named apart from the problems so that their values are known to be there
  if (problems.length > 0 || 'problem' in claudeReview || 'problem' in ownerReview) {
    return { problems }
  }
  return {
    definition: {
      claudeReview: claudeReview.value,
      ownerReview: ownerReview.value,
      tasks: tasks.flatMap((task) => {
        return 'value' in task ? [task.value] : []
      }),
    },
  }
}

/**
 * A piece's definition with only its own tasks, when it has some of its plan's (`yarn work open --tasks`), as the status
 * counts them; all of them when none are said.
 */
export function withOwnTasks(reading: DefinitionReading, own: readonly number[] | undefined): DefinitionReading {
  if ('problems' in reading || !own?.length) {
    return reading
  }
  const tasks = reading.definition.tasks.filter((task) => {
    return own.includes(task.n)
  })
  return tasks.length > 0
    ? { definition: { ...reading.definition, tasks } }
    : { problems: [`its own tasks, ${own.join(', ')}, are none of its plan's`] }
}

/** Whether the line `- <who> review: yes|no` says yes; the first such line counts, and none says no. */
function reviewOf(lines: readonly string[], who: 'Claude' | 'Owner'): Reading<boolean> {
  const pattern = new RegExp(`^- ${who} review:\\s*(.*?)\\s*$`, 'i')
  const said = lines
    .map((line) => {
      return pattern.exec(line)?.[1]
    })
    .find((value) => {
      return value !== undefined
    })
  const answer = (said ?? 'no').toLowerCase()
  return answer === 'yes' || answer === 'no'
    ? { value: answer === 'yes' }
    : { problem: `"- ${who} review:" says "${said}", not yes or no` }
}

/** A task heading's title, model and split reason; the first task has none, every other one must. */
function definedTaskOf(task: PlanTask): Reading<DefinedTask> {
  const [, title = '', inParentheses = ''] = TITLE_AND_PARENTHESES_PATTERN.exec(task.title) ?? []
  const [model = '', ...rest] = inParentheses.split(',').map((part) => {
    return part.trim()
  })
  if (!MODEL_PATTERN.test(model)) {
    const form = task.n === 1 ? '(<model>)' : '(<model>, split: model|scope)'
    return { problem: `task ${task.n} has no model: its line ends ${form}` }
  }
  const split = splitOf(rest.join(','))
  if (task.n === 1) {
    return split === undefined ? { value: { n: 1, title, model } } : { problem: 'task 1 is no split: "(<model>)"' }
  }
  if (split === undefined) {
    return { problem: `task ${task.n} says no split: "(<model>, split: model)" or "(<model>, split: scope)"` }
  }
  return isSplitReason(split)
    ? { value: { n: task.n, title, model, split } }
    : { problem: `task ${task.n}'s split is "${split}", not model or scope` }
}

/** What `split: <reason>` says, or none when it is not there. */
function splitOf(text: string): string | undefined {
  return text ? (SPLIT_PATTERN.exec(text)?.[1]?.trim() ?? text) : undefined
}

function isSplitReason(word: string): word is SplitReason {
  return (SPLIT_REASONS as readonly string[]).includes(word)
}

/** A problem when the plan has no task, or its tasks are not numbered 1, 2, 3 in order. */
function numberingProblem(tasks: readonly PlanTask[]): string | undefined {
  if (tasks.length === 0) {
    return `no task: "${BLANK_TASK_HEADING}"`
  }
  const isInOrder = tasks.every((task, i) => {
    return task.n === i + 1
  })
  return isInOrder
    ? undefined
    : `the tasks are numbered ${tasks
        .map((task) => {
          return task.n
        })
        .join(', ')}, not 1 to ${tasks.length} in order`
}
