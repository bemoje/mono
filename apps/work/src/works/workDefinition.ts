/**
 * A work's definition: the head of its plan paper. Two lines may say its reviews, `- Claude review: yes|no` and
 * `- Owner review: yes|no`: a line not there is no; each subtask's heading says its model, `### Task N: <title> (<model>)`, and from the second
 * subtask on why it is a subtask of its own, `(<model>, split: model)` or `(<model>, split: scope)`.
 */
import type { PlanSubtask } from './planSubtasks'
import { BLANK_SUBTASK_HEADING } from './planSubtasks'
import { linesOutsideFences } from './planSubtasks'
import { planSubtasks } from './planSubtasks'

/** Why a subtask is not part of the one before: another model suits it, or the scope is too large for one sub agent. */
const SPLIT_REASONS = ['model', 'scope'] as const
type SplitReason = (typeof SPLIT_REASONS)[number]

export type DefinedSubtask = {
  readonly n: number
  /** Its heading's title, without the model. */
  readonly title: string
  readonly model: string
  /** None of the first subtask. */
  readonly split?: SplitReason
}

export type WorkDefinition = {
  readonly claudeReview: boolean
  readonly ownerReview: boolean
  readonly subtasks: readonly DefinedSubtask[]
}

/** A plan's definition, or what keeps its head from being one. */
export type DefinitionReading = { readonly definition: WorkDefinition } | { readonly problems: readonly string[] }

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
  const headings = planSubtasks(plan)
  const subtasks = headings.map(definedSubtaskOf)
  const numbering = numberingProblem(headings)
  const problems = [
    ...[claudeReview, ownerReview, ...subtasks].flatMap((reading) => {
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
      subtasks: subtasks.flatMap((subtask) => {
        return 'value' in subtask ? [subtask.value] : []
      }),
    },
  }
}

/**
 * A work's definition with only its own subtasks, when it has some of its plan's (`yarn work open --subtasks`), as the status
 * counts them; all of them when none are said.
 */
export function withOwnSubtasks(
  reading: DefinitionReading,
  own: readonly number[] | undefined
): DefinitionReading {
  if ('problems' in reading || !own?.length) {
    return reading
  }
  const subtasks = reading.definition.subtasks.filter((subtask) => {
    return own.includes(subtask.n)
  })
  return subtasks.length > 0
    ? { definition: { ...reading.definition, subtasks } }
    : { problems: [`its own subtasks, ${own.join(', ')}, are none of its plan's`] }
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

/** A subtask heading's title, model and split reason; the first subtask has none, every other one must. */
function definedSubtaskOf(subtask: PlanSubtask): Reading<DefinedSubtask> {
  const [, title = '', inParentheses = ''] = TITLE_AND_PARENTHESES_PATTERN.exec(subtask.title) ?? []
  const [model = '', ...rest] = inParentheses.split(',').map((part) => {
    return part.trim()
  })
  if (!MODEL_PATTERN.test(model)) {
    const form = subtask.n === 1 ? '(<model>)' : '(<model>, split: model|scope)'
    return { problem: `subtask ${subtask.n} has no model: its line ends ${form}` }
  }
  const split = splitOf(rest.join(','))
  if (subtask.n === 1) {
    return split === undefined
      ? { value: { n: 1, title, model } }
      : { problem: 'subtask 1 is no split: "(<model>)"' }
  }
  if (split === undefined) {
    return {
      problem: `subtask ${subtask.n} says no split: "(<model>, split: model)" or "(<model>, split: scope)"`,
    }
  }
  return isSplitReason(split)
    ? { value: { n: subtask.n, title, model, split } }
    : { problem: `subtask ${subtask.n}'s split is "${split}", not model or scope` }
}

/** What `split: <reason>` says, or none when it is not there. */
function splitOf(text: string): string | undefined {
  return text ? (SPLIT_PATTERN.exec(text)?.[1]?.trim() ?? text) : undefined
}

function isSplitReason(word: string): word is SplitReason {
  return (SPLIT_REASONS as readonly string[]).includes(word)
}

/** A problem when the plan has no subtask, or its subtasks are not numbered 1, 2, 3 in order. */
function numberingProblem(subtasks: readonly PlanSubtask[]): string | undefined {
  if (subtasks.length === 0) {
    return `no subtask: "${BLANK_SUBTASK_HEADING}"`
  }
  const isInOrder = subtasks.every((subtask, i) => {
    return subtask.n === i + 1
  })
  return isInOrder
    ? undefined
    : `the subtasks are numbered ${subtasks
        .map((subtask) => {
          return subtask.n
        })
        .join(', ')}, not 1 to ${subtasks.length} in order`
}
