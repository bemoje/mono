import { splitLines } from './internal/splitLines'
import { trimBlankLines } from './internal/trimBlankLines'

// behind a backtick fence there is no backtick: such a line is inline code
const OPENING_FENCE = /^(?<indent> {0,3})(?<fence>`{3,}(?=[^`]*$)|~{3,})[ \t]*(?<language>[^ \t]+)?/
const CLOSING_FENCE = /^ {0,3}(?<fence>`{3,}|~{3,})[ \t]*$/
const BYTE_ORDER_MARK = /^\uFEFF/

/**
 * Parses the first fenced code block of a Markdown text. A block that is not closed runs to the end of the text.
 * @throws when there is no code block
 */
export function mdParseCodeBlock(markdown: string): { language: string | undefined; code: string } {
  const lines = splitLines(markdown.replace(BYTE_ORDER_MARK, ''))
  for (const [index, line] of lines.entries()) {
    const opening = OPENING_FENCE.exec(line)?.groups
    if (opening) {
      const { indent, fence, language } = opening
      const code = readCode(lines.slice(index + 1), fence, indent.length)
      return { language, code }
    }
  }
  throw new Error('Could not parse the markdown code block.')
}

function readCode(lines: readonly string[], openingFence: string, indentLength: number): string {
  const end = lines.findIndex((line) => {
    // the same character, at least as many
    return CLOSING_FENCE.exec(line)?.groups?.fence.startsWith(openingFence)
  })
  const fenceIndent = new RegExp(`^ {0,${indentLength}}`)
  const codeLines = lines.slice(0, end < 0 ? lines.length : end).map((line) => {
    return line.replace(fenceIndent, '')
  })
  return trimBlankLines(codeLines).join('\n')
}
