import type { ProfileBlock } from './ProfileBlock'
import type { ProfileChange } from './ProfileChange'
import { findOwnLines } from './findOwnLines'
import { isPartOfLineBefore } from './isPartOfLineBefore'
import { lineEndOf } from './lineEndOf'
import { linesOf } from './linesOf'

/**
 * Takes the lines of an app out of the text of a profile. Every other line stays as it is, with its line end.
 *
 * @throws When the code before the block would not be whole without it.
 */
export function withoutBlock(text: string, block: ProfileBlock, filepath: string): ProfileChange {
  const lines = linesOf(text)
  const { at, own, left } = findOwnLines(lines, block, filepath)
  if (at !== undefined && isPartOfLineBefore(lines, at, block.syntax.unfinished)) {
    throw new Error(
      `${filepath} has '${block.start}' on line ${at + 1} inside a command that begins earlier and ` +
        'would break without it. Nothing is changed: remove it by hand.'
    )
  }
  const taken = lines.filter((_, index) => {
    return own.has(index)
  })
  const remaining = lines
    .filter((_, index) => {
      return !own.has(index)
    })
    .join('')
  const last = lines.at(-1) ?? ''
  const added = last === `${block.endAfterAdded}${lineEndOf(last)}` ? lineEndOf(remaining) : ''
  return { text: remaining.slice(0, remaining.length - added.length), taken: taken.join(''), left }
}
