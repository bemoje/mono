import type { ConfigMistake } from '../../types/ConfigMistake'

/** Sorts mistakes in the order that their places have in the file. Mistakes with the same place keep their order. */
export function inFileOrder<T extends ConfigMistake>(mistakes: readonly T[], content: unknown): T[] {
  return mistakes.toSorted((a, b) => {
    return compare(positionsOf(content, a.place), positionsOf(content, b.place))
  })
}

// this gives the position of each key of the place in its object. A key that is
// not there comes after the others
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

// a mistake in an object comes before a mistake in one of its properties
function compare(a: readonly number[], b: readonly number[]): number {
  const at = a.findIndex((position, i) => {
    return position !== b[i]
  })
  return at === -1 ? a.length - b.length : a[at] - (b[at] ?? -1)
}
