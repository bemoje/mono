import type { ProfileBlock } from './ProfileBlock'
import type { ProfileChange } from './ProfileChange'
import { findOwnLines } from './findOwnLines'
import { lineEndOf } from './lineEndOf'
import { linesOf } from './linesOf'

/**
 * Puts the block of an app into the text of a profile, in place of the lines of the app, or else after the last line.
 * Every other line stays as it is, with its line end.
 */
export function withBlock(text: string, block: ProfileBlock, filepath: string): ProfileChange {
  const lines = linesOf(text)
  const { at, own, left } = findOwnLines(lines, block, filepath)
  const taken = lines.filter((_, index) => {
    return own.has(index)
  })
  // this is the last line end in the text, as a file may have more than one
  // kind
  const lastLineEnd = text.match(/\r\n|\r|\n/g)?.at(-1) ?? '\n'
  const lineEnd = (at !== undefined && lineEndOf(lines[at])) || lastLineEnd
  const added = at !== undefined || !text || lineEndOf(text) ? '' : lineEnd
  const wasAdded = taken.some((line) => {
    return line === `${block.endAfterAdded}${lineEndOf(line)}`
  })
  // The comment at the end gets a line end too. Otherwise a text that is
  // appended to the file later would be part of it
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
