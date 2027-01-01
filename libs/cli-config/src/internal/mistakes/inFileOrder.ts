import type { ConfigMistake } from '../../types/ConfigMistake'

/** The mistakes in the order of their places in the content, those of one place as they are handed. */
export function inFileOrder<T extends ConfigMistake>(mistakes: readonly T[], content: unknown): T[] {
  return mistakes.toSorted((a, b) => {
    return compare(positionsOf(content, a.place), positionsOf(content, b.place))
  })
}

// the position of each key of a place among those beside it, one that is not
// there after them
function positionsOf(content: unknown, place: readonly string[]): number[] {
  let value = content
  return place.map((key) => {
    const beside = value && typeof value === 'object' ? Object.entries(value) : []
    const position = beside.findIndex(([name]) => {
      return name === key
    })
    value = beside[position]?.[1]
    return position === -1 ? beside.length : position
  })
}

// what is above goes before what is in it
function compare(a: readonly number[], b: readonly number[]): number {
  const at = a.findIndex((position, i) => {
    return position !== b[i]
  })
  return at === -1 ? a.length - b.length : a[at] - (b[at] ?? -1)
}
