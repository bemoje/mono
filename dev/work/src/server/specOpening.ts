import { linesOutsideFences } from '../works/definitionLines'

// A longer opening of a spec is shown in part
const WHOLE_MAX_CHARACTERS = 1500
const PART_MAX_CHARACTERS = 600
const TITLE_PATTERN = /^# /
const SUBTASK_HEADING_PATTERN = /^### Subtask \d+: /
const HEADING_PATTERN = /^#{1,6} /

/** What the page of a work shows of its spec: all it says before its subtasks, or the first of that. */
export type SpecOpening = { readonly text: string; readonly isWhole: boolean }

/**
 * The spec after its title and before its first `### Subtask` heading, which the table of the page has. One too long is
 * its first paragraphs, at least one, with no heading.
 */
export function specOpening(spec: string): SpecOpening {
  const lines = spec.split(/\r?\n/)
  const outside = linesOutsideFences(spec)
  const title = outside.find(({ text }) => {
    return TITLE_PATTERN.test(text)
  })
  const start = title ? title.index + 1 : 0
  const firstSubtask = outside.find(({ text, index }) => {
    return index >= start && SUBTASK_HEADING_PATTERN.test(text)
  })
  const body = withoutLastHeadings(lines.slice(start, firstSubtask?.index ?? lines.length))
  const whole = body.join('\n').trim()
  return whole.length <= WHOLE_MAX_CHARACTERS
    ? { text: whole, isWhole: true }
    : { text: firstParagraphsOf(body.join('\n')), isWhole: false }
}

// A heading with nothing under it, as that over the subtasks
function withoutLastHeadings(lines: readonly string[]): readonly string[] {
  const last = lines.findLastIndex((line) => {
    return line.trim() !== '' && !HEADING_PATTERN.test(line)
  })
  return lines.slice(0, last + 1)
}

function firstParagraphsOf(body: string): string {
  let part = ''
  for (const paragraph of paragraphsOf(body)) {
    const longer = part ? `${part}\n\n${paragraph}` : paragraph
    if (part && longer.length > PART_MAX_CHARACTERS) {
      break
    }
    part = longer
  }
  return part
}

// What blank lines part, headings left out; a fenced block stays in one
function paragraphsOf(body: string): string[] {
  const outside = new Map(
    linesOutsideFences(body).map(({ text, index }) => {
      return [index, text]
    })
  )
  const paragraphs: string[][] = [[]]
  for (const [index, line] of body.split('\n').entries()) {
    const unfenced = outside.get(index)
    if (unfenced !== undefined && (unfenced.trim() === '' || HEADING_PATTERN.test(unfenced))) {
      paragraphs.push([])
    } else {
      paragraphs.at(-1)?.push(line)
    }
  }
  return paragraphs
    .map((lines) => {
      return lines.join('\n').trimEnd()
    })
    .filter(Boolean)
}
