import type { ProfileBlock } from './ProfileBlock'
import { findOwnLines } from './findOwnLines'
import { linesOf } from './linesOf'

/**
 * The text of a profile with the block in the place of what it has of the app, or else after its last line, and what
 * it took the place of. Every other line stays as it is, with its line end.
 */
export function withBlock(
  text: string,
  block: ProfileBlock,
  filepath: string
): { text: string; replaced: string[] } {
  const lines = linesOf(text)
  const { at, own } = findOwnLines(lines, block, filepath)
  // that of the line before: a file may have more than one kind
  const lastLineEnd = text.match(/\r\n|\r|\n/g)?.at(-1) ?? '\n'
  const lineEnd = (at !== undefined && lineEndOf(lines[at])) || lastLineEnd
  // also after the end: what is appended to the file later would else be part
  // of that comment
  const written = [block.start, block.line, block.end]
    .map((line) => {
      return `${line}${lineEnd}`
    })
    .join('')
  if (at === undefined) {
    const separator = !text || /[\r\n]$/.test(text) ? '' : lineEnd
    return { text: `${text}${separator}${written}`, replaced: [] }
  }
  const changed = lines.map((line, index) => {
    if (index === at) {
      return written
    }
    return own.has(index) ? '' : line
  })
  const replaced = lines.filter((_, index) => {
    return own.has(index)
  })
  return { text: changed.join(''), replaced }
}

function lineEndOf(line: string): string {
  return /[\r\n]*$/.exec(line)![0]
}
