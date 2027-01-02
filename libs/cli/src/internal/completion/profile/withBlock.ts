import type { ProfileBlock } from './ProfileBlock'
import type { ProfileChange } from './ProfileChange'
import { findOwnLines } from './findOwnLines'
import { lineEndOf } from './lineEndOf'
import { linesOf } from './linesOf'

/**
 * The text of a profile with the block in the place of what it has of the app, or else after its last line. Every other
 * line stays as it is, with its line end.
 */
export function withBlock(text: string, block: ProfileBlock, filepath: string): ProfileChange {
  const lines = linesOf(text)
  const { at, own, left } = findOwnLines(lines, block, filepath)
  const taken = lines.filter((_, index) => {
    return own.has(index)
  })
  // that of the line before: a file may have more than one kind
  const lastLineEnd = text.match(/\r\n|\r|\n/g)?.at(-1) ?? '\n'
  const lineEnd = (at !== undefined && lineEndOf(lines[at])) || lastLineEnd
  const added = at !== undefined || !text || lineEndOf(text) ? '' : lineEnd
  const wasAdded = taken.some((line) => {
    return line === `${block.endAfterAdded}${lineEndOf(line)}`
  })
  // also after the end: what is appended to the file later would else be part
  // of that comment
  const written = [block.start, block.line, added || wasAdded ? block.endAfterAdded : block.end]
    .map((line) => {
      return `${line}${lineEnd}`
    })
    .join('')
  if (at === undefined) {
    return { text: `${text}${added}${written}`, taken: '', left }
  }
  const changed = lines.map((line, index) => {
    if (index === at) {
      return written
    }
    return own.has(index) ? '' : line
  })
  return { text: changed.join(''), taken: taken.join(''), left }
}
