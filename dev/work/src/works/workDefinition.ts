import type { DefinitionLine } from './definitionLines'
import type { Gate } from '../events/writtenEvent'
import { definitionLines } from './definitionLines'

const SUBTASK_KINDS = ['build', 'review', 'owner-review', 'tests', 'gate', 'browser-check'] as const
export type SubtaskKind = (typeof SUBTASK_KINDS)[number]

export type DefinedSubtask = {
  readonly n: number
  /** Its line's title, without what is in parentheses. */
  readonly title: string
  readonly kind: SubtaskKind
  /** The model of its sub agent; none of an owner review and a gate, which no sub agent does. */
  readonly model?: string
  /** The gate that a gate subtask runs. */
  readonly gate?: Gate
}

/**
 * The subtasks a work's spec names, in order, each in a line `### Subtask N: <title> (<kind>, <model>)`, an owner
 * review `(owner-review)` and a gate `(gate: yarn prepush)` with no model. A definition is one subtask or more, of any
 * kinds, numbered from 1 in the order they are done.
 */
export type WorkDefinition = { readonly subtasks: readonly DefinedSubtask[] }

/** A spec's definition, or what keeps it from being one. */
export type DefinitionReading = { readonly definition: WorkDefinition } | { readonly problems: readonly string[] }

type Reading<T> = { readonly value: T } | { readonly problem: string }

/** The lines a new spec holds for its subtasks, to fill in: its author removes those the work does not need. */
export const BLANK_SUBTASK_LINES = [
  '### Subtask 1: <title> (build, <model>)',
  '### Subtask 2: <title> (review, <model>)',
  '### Subtask 3: <title> (tests, <model>)',
  '### Subtask 4: <title> (gate: yarn prepush)',
] as const

// The kinds a sub agent does, on the model its line names
const KINDS_WITH_MODEL: ReadonlySet<string> = new Set(['build', 'review', 'tests', 'browser-check'])
const MODEL_PATTERN = /^[a-z][\w.-]*$/
// A title that ends in what is in parentheses: the title may hold none
const TITLE_AND_PARENTHESES_PATTERN = /^([^()]*?)\s*\(([^()]*)\)$/
const GATE_KIND_PATTERN = /^gate:\s*(.*)$/
const BLANK_TITLE = '<title>'
// The one gate a subtask runs: what is landed or merged has passed it
const SUBTASK_GATE: Gate = 'prepush'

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
  ]
  return problems.length > 0 ? { problems } : { definition: { subtasks } }
}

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

/** The kind of a subtask with its model or its gate, as its line has them: `build, opus`. */
export function subtaskModelText({ kind, model, gate }: DefinedSubtask): string {
  if (gate) {
    return `gate: yarn ${gate}`
  }
  return model === undefined ? kind : `${kind}, ${model}`
}

function isKindWithModel(kind: string): kind is Exclude<SubtaskKind, 'owner-review' | 'gate'> {
  return KINDS_WITH_MODEL.has(kind)
}

function gateSubtaskOf(line: {
  readonly n: number
  readonly title: string
  readonly gate: string
  readonly hasModel: boolean
}): Reading<DefinedSubtask> {
  const { n, title } = line
  if (line.gate !== `yarn ${SUBTASK_GATE}`) {
    return { problem: `subtask ${n}: gate names "${line.gate}", not yarn ${SUBTASK_GATE}` }
  }
  return line.hasModel
    ? { problem: `subtask ${n} (gate) takes no model` }
    : { value: { n, title, kind: 'gate', gate: SUBTASK_GATE } }
}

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
