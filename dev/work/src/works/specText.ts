import { BLANK_SUBTASK_LINES } from './workDefinition'
import type { DefinedSubtask } from './workDefinition'
import { linesOutsideFences } from './definitionLines'
import { readDefinition } from './workDefinition'
import { renderTOC } from '@bemoje/devkit/src/lib/readme/renderTOC'

const SUBTASK_HEADING_PATTERN = /^### Subtask \d+: /
const SECTION_HEADING_PATTERN = /^#{1,3} /
const TITLE_HEADING_PATTERN = /^# /
const CONTENTS_LINE_PATTERN = /^\s*- \[.+\]\(#.*\)\s*$/
// With parentheses it would be no title of a subtask
const ONE_BUILD_TITLE = 'Build'

/** The text of a new spec: its table of contents, its title, and the lines of subtasks to fill in. */
export function newSpecText(title: string): string {
  const subtaskLines = BLANK_SUBTASK_LINES.flatMap((line) => {
    return [line, '']
  })
  return withContents([`# ${title}`, '', '## Subtasks', '', ...subtaskLines].join('\n'))
}

/**
 * The text of the spec of a work that one build does.
 *
 * @throws When it is no definition of exactly that build: the model is none, or the text has a subtask line of its own.
 */
export function oneBuildSpecText(asked: {
  readonly title: string
  readonly text: string
  readonly model: string
}): string {
  const { title, text, model } = asked
  const subtaskLine = `### Subtask 1: ${ONE_BUILD_TITLE} (build, ${model})`
  const spec = withContents([`# ${title}`, '', text.trim(), '', '## Subtasks', '', subtaskLine, ''].join('\n'))
  const [, ...others] = subtasksOf(spec, `"${title}" cannot be opened by its text`)
  if (others.length > 0) {
    throw new Error(`"${title}" cannot be opened by its text: that has subtasks of its own. Write a spec`)
  }
  return spec
}

/**
 * A spec with one more subtask, `<title> (<kind>, <model>)`, after the ones there, and it. The table of contents above
 * the title is made anew when there is one.
 *
 * @throws When the spec is no definition, or would be none with it.
 */
export function withAddedSubtask(
  spec: string,
  line: string
): { readonly spec: string; readonly subtask: DefinedSubtask } {
  if (/[\r\n]/.test(line)) {
    throw new Error('a subtask is added by one line: <title> (<kind>, <model>)')
  }
  const before = subtasksOf(spec, 'its spec is no definition, so no subtask is added')
  const n = before.length + 1
  const isCrlf = spec.includes('\r\n')
  const added = withContentsAnew(
    withSubtaskLast(spec.replaceAll('\r\n', '\n'), `### Subtask ${n}: ${line.trim()}`)
  )
  const after = subtasksOf(added, 'the subtask is not added')
  const subtask = after.at(-1)
  if (after.length !== n || !subtask) {
    throw new Error(`the subtask is not added: the spec would have ${after.length} subtasks, not ${n}`)
  }
  return { spec: isCrlf ? added.replaceAll('\n', '\r\n') : added, subtask }
}

function subtasksOf(spec: string, refused: string): readonly DefinedSubtask[] {
  const reading = readDefinition(spec)
  if ('problems' in reading) {
    throw new Error(`${refused}:\n- ${reading.problems.join('\n- ')}`)
  }
  return reading.definition.subtasks
}

// After all that the last subtask says
function withSubtaskLast(spec: string, heading: string): string {
  const [lines, outsideFences] = [spec.split('\n'), linesOutsideFences(spec)]
  const last = outsideFences.findLastIndex(({ text }) => {
    return SUBTASK_HEADING_PATTERN.test(text)
  })
  const next = outsideFences.slice(last + 1).find(({ text }) => {
    return SECTION_HEADING_PATTERN.test(text)
  })
  const at = next?.index ?? lines.length
  const above = lines.slice(0, at).join('\n').trimEnd()
  return [above, '', heading, '', ...lines.slice(at)].join('\n')
}

function withContents(body: string): string {
  return `${renderTOC(body)}\n\n${body}`
}

// As it is when more than a table of contents stands above the title, or none
function withContentsAnew(spec: string): string {
  const title = linesOutsideFences(spec).find(({ text }) => {
    return TITLE_HEADING_PATTERN.test(text)
  })
  const lines = spec.split('\n')
  const above = lines.slice(0, title?.index ?? 0).filter((line) => {
    return line.trim()
  })
  const isContents =
    above.length > 0 &&
    above.every((line) => {
      return CONTENTS_LINE_PATTERN.test(line)
    })
  return isContents ? withContents(lines.slice(title?.index).join('\n')) : spec
}
