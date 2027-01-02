import type { ProfileBlock } from './ProfileBlock'
import { findLinesInSpans } from './findLinesInSpans'
import { isPartOfLineBefore } from './isPartOfLineBefore'
import { lineEndOf } from './lineEndOf'

type OwnLines = {
  /** The index of the line where the block is, or where it goes in place of a line of the app. */
  at?: number
  /** The index of every line of the app. */
  own: ReadonlySet<number>
  /**
   * The numbers of the lines that have a line of the app in them and stay, because they hold more, or are part of
   * something longer.
   */
  left: readonly number[]
}

/**
 * Finds the lines of an app in a profile: its block, and the lines that load its script without one.
 *
 * @throws When the profile has more than one block of the app, a part of one, or one inside a text or another comment.
 */
export function findOwnLines(lines: readonly string[], block: ProfileBlock, filepath: string): OwnLines {
  const { spans, unfinished } = block.syntax
  const inSpans = findLinesInSpans(lines, spans)
  const starts = indicesOf(lines, (line) => {
    return line.trim() === block.start
  })
  const ends = indicesOf(lines, (line) => {
    return line.trim() === block.end
  })
  // an indented line is part of what the user wrote around it
  const loose = indicesOf(lines, (line, index) => {
    const isAlone = !inSpans.has(index) && !isPartOfLineBefore(lines, index, unfinished)
    return block.looseLines.includes(line.trimEnd()) && isAlone
  })
  const quoted = [...starts, ...ends].filter((index) => {
    return inSpans.has(index)
  })
  if (quoted.length) {
    throw new Error(
      `${filepath} has '${block.start}' or '${block.end}' within a text or another comment, ` +
        `${linesNamed(quoted)}. Nothing is changed: fix it by hand.`
    )
  }
  if (starts.length || ends.length) {
    assertOneBlock(starts, ends, block, filepath)
  }
  const [first] = starts
  const inBlock = Array.from({ length: starts.length && ends[0] - first + 1 }, (_, index) => {
    return first + index
  })
  const own = new Set([...loose, ...inBlock])
  const left = indicesOf(lines, (line, index) => {
    const holdsOne = block.looseLines.some((known) => {
      return line.includes(known)
    })
    return holdsOne && !own.has(index) && !line.trimStart().startsWith('#')
  })
  return { at: first ?? loose[0], own, left: left.map(numberOf) }
}

function indicesOf(lines: readonly string[], isOne: (line: string, index: number) => boolean): number[] {
  return lines.flatMap((line, index) => {
    return isOne(line.slice(0, line.length - lineEndOf(line).length), index) ? [index] : []
  })
}

function assertOneBlock(
  starts: readonly number[],
  ends: readonly number[],
  block: ProfileBlock,
  filepath: string
): void {
  if (starts.length !== 1 || ends.length !== 1 || ends[0] < starts[0]) {
    throw new Error(
      `${filepath} has '${block.start}' ${linesNamed(starts)}, and '${block.end}' ${linesNamed(ends)}: ` +
        'there must be one of each, the start first. Nothing is changed: fix it by hand.'
    )
  }
}

function linesNamed(indices: readonly number[]): string {
  return indices.length ? `on line ${indices.map(numberOf).join(' and ')}` : 'nowhere'
}

function numberOf(index: number): number {
  return index + 1
}
