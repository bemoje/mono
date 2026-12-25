/**
 * A work's definition: the subtasks its spec names, in order, each in a line `### Subtask N: <title> (<kind>, <model>)`,
 * an owner review `(owner-review)` and a gate `(gate: yarn <gate>)` with no model. A definition is at least one build,
 * then a review, then a `yarn prepush`; an owner review may follow the review, tests the owner review (or the review),
 * a browser check the gate.
 */
import type { DefinitionLine } from './definitionLines'
import { GATES } from '../events/writtenEvent'
import type { Gate } from '../events/writtenEvent'
import { definitionLines } from './definitionLines'

/** What a subtask is: who does it, and how it is done. */
const SUBTASK_KINDS = ['build', 'review', 'owner-review', 'tests', 'gate', 'browser-check'] as const
export type SubtaskKind = (typeof SUBTASK_KINDS)[number]

export type DefinedSubtask = {
  readonly n: number
  /** Its line's title, without what is in parentheses. */
  readonly title: string
  readonly kind: SubtaskKind
  /** The model of its sub agent; none of an owner review and a gate, which no sub agent does. */
  readonly model?: string
  /** The gate a `gate` runs. */
  readonly gate?: Gate
}

export type WorkDefinition = { readonly subtasks: readonly DefinedSubtask[] }

/** A spec's definition, or what keeps it from being one. */
export type DefinitionReading = { readonly definition: WorkDefinition } | { readonly problems: readonly string[] }

type Reading<T> = { readonly value: T } | { readonly problem: string }

/** The lines a new spec holds for its subtasks, to fill in. Its author removes the tests when there is nothing to test. */
export const BLANK_SUBTASK_LINES = [
  '### Subtask 1: <title> (build, <model>)',
  '### Subtask 2: <title> (review, <model>)',
  '### Subtask 3: <title> (tests, <model>)',
  '### Subtask 4: <title> (gate: yarn prepush)',
] as const

/** The kinds a sub agent does, on the model its line names. */
const KINDS_WITH_MODEL: ReadonlySet<string> = new Set(['build', 'review', 'tests', 'browser-check'])
const MODEL_PATTERN = /^[a-z][\w.-]*$/
/** A title that ends in what is in parentheses: the title may hold none. */
const TITLE_AND_PARENTHESES_PATTERN = /^([^()]*?)\s*\(([^()]*)\)$/
const GATE_KIND_PATTERN = /^gate:\s*(.*)$/
const BLANK_TITLE = '<title>'
/** The kinds of a definition in their order, each as `kindsInOrder` writes it. */
const ORDER_PATTERN = /^(?:build, )+review, (?:owner-review, )?(?:tests, )?gate: yarn prepush(?:, browser-check)?$/
const ORDER_FORM = 'build..., review, [owner-review], [tests], gate: yarn prepush, [browser-check]'

/** The definition a spec's text gives, or every problem of it, each in one line that says the form. */
export function readDefinition(spec: string): DefinitionReading {
  const lines = definitionLines(spec)
  const readings = lines.map(definedSubtaskOf)
  const subtasks = readings.flatMap((reading) => {
    return 'value' in reading ? [reading.value] : []
  })
  const problems = [
    ...readings.flatMap((reading) => {
      return 'problem' in reading ? [reading.problem] : []
    }),
    ...numberingProblems(lines),
    ...(subtasks.length === readings.length ? orderProblems(subtasks) : []),
  ]
  return problems.length > 0 ? { problems } : { definition: { subtasks } }
}

/** A subtask's line read: its title, kind, and model or gate. */
function definedSubtaskOf(line: DefinitionLine): Reading<DefinedSubtask> {
  const [, title = line.rest, inParentheses = ''] = TITLE_AND_PARENTHESES_PATTERN.exec(line.rest) ?? []
  if (!title.trim() || title.includes(BLANK_TITLE)) {
    return { problem: `subtask ${line.n} has no title: "${BLANK_TITLE}" is to be filled in` }
  }
  const [kind = '', model, ...rest] = inParentheses.split(',').map((part) => {
    return part.trim()
  })
  const gate = GATE_KIND_PATTERN.exec(kind)?.[1]
  if (gate !== undefined) {
    return gateSubtaskOf({ n: line.n, title, gate, hasModel: model !== undefined })
  }
  if (kind === 'owner-review') {
    return model === undefined
      ? { value: { n: line.n, title, kind } }
      : { problem: `subtask ${line.n} (owner-review) takes no model` }
  }
  if (!isKindWithModel(kind)) {
    return { problem: `subtask ${line.n}: "${kind}" is no kind: ${SUBTASK_KINDS.join(', ')}` }
  }
  if (model === undefined || rest.length > 0 || !MODEL_PATTERN.test(model)) {
    return { problem: `subtask ${line.n} (${kind}) has no model: its line ends (${kind}, <model>)` }
  }
  return { value: { n: line.n, title, kind, model } }
}

function isKindWithModel(kind: string): kind is Exclude<SubtaskKind, 'owner-review' | 'gate'> {
  return KINDS_WITH_MODEL.has(kind)
}

/** A gate's subtask: `yarn <gate>`, one of `GATES`, and no model. */
function gateSubtaskOf(line: {
  readonly n: number
  readonly title: string
  readonly gate: string
  readonly hasModel: boolean
}): Reading<DefinedSubtask> {
  const { n, title } = line
  const gate = GATES.find((one) => {
    return `yarn ${one}` === line.gate
  })
  if (!gate) {
    const named = GATES.map((one) => {
      return `yarn ${one}`
    })
    const choices = `${named.slice(0, -1).join(', ')} or ${named.at(-1)}`
    return { problem: `subtask ${n}: gate names "${line.gate}", not ${choices}` }
  }
  return line.hasModel
    ? { problem: `subtask ${n} (gate) takes no model` }
    : { value: { n, title, kind: 'gate', gate } }
}

/** A problem when there is no subtask, or the subtasks are not numbered 1, 2, 3 in order. */
function numberingProblems(lines: readonly DefinitionLine[]): string[] {
  if (lines.length === 0) {
    return [`no subtask: "${BLANK_SUBTASK_LINES[0]}"`]
  }
  const numbers = lines.map((line) => {
    return line.n
  })
  const isInOrder = numbers.every((n, i) => {
    return n === i + 1
  })
  return isInOrder ? [] : [`the subtasks are numbered ${numbers.join(', ')}, not 1 to ${numbers.length} in order`]
}

/** A problem when the kinds are not in the order of a definition. */
function orderProblems(subtasks: readonly DefinedSubtask[]): string[] {
  const kinds = kindsInOrder(subtasks)
  return ORDER_PATTERN.test(kinds) ? [] : [`the subtasks are ${kinds}: a definition is ${ORDER_FORM}`]
}

/** The kinds of the subtasks in their order, a gate with what it runs: `build, review, tests, gate: yarn prepush`. */
function kindsInOrder(subtasks: readonly DefinedSubtask[]): string {
  return subtasks
    .map((subtask) => {
      return subtask.gate ? `gate: yarn ${subtask.gate}` : subtask.kind
    })
    .join(', ')
}
