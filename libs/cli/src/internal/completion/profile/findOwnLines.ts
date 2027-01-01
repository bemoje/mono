import type { ProfileBlock } from './ProfileBlock'

// where an app is in the lines of a profile: the line where the block is or
// goes, and every line of the app
type OwnLines = { at?: number; own: ReadonlySet<number> }

/**
 * The lines of the block of an app, and those that load its script without one. A block that is not whole, or more than
 * one, is not guessed at.
 */
export function findOwnLines(lines: readonly string[], block: ProfileBlock, filepath: string): OwnLines {
  const starts = indicesOf(lines, (line) => {
    return line.trim() === block.start
  })
  const ends = indicesOf(lines, (line) => {
    return line.trim() === block.end
  })
  // an indented one is part of what the user wrote around it
  const loose = indicesOf(lines, (line) => {
    return block.looseLines.includes(line.trimEnd())
  })
  if (!starts.length && !ends.length) {
    return { at: loose[0], own: new Set(loose) }
  }
  const [first] = starts
  const [last] = ends
  if (starts.length !== 1 || ends.length !== 1 || last < first) {
    throw new Error(
      `${filepath} has '${block.start}' ${linesNamed(starts)}, and '${block.end}' ${linesNamed(ends)}: ` +
        'it takes one of each, in that order. Nothing is changed: mend it by hand.'
    )
  }
  const inBlock = Array.from({ length: last - first + 1 }, (_, index) => {
    return first + index
  })
  return { at: first, own: new Set([...loose, ...inBlock]) }
}

function indicesOf(lines: readonly string[], isOne: (line: string) => boolean): number[] {
  return lines.flatMap((line, index) => {
    return isOne(line.replace(/[\r\n]+$/, '')) ? [index] : []
  })
}

function linesNamed(indices: readonly number[]): string {
  const numbers = indices.map((index) => {
    return index + 1
  })
  return numbers.length ? `on line ${numbers.join(' and ')}` : 'nowhere'
}
