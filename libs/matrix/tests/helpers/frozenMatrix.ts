import type { ReadonlyMatrix } from '../../src/types/ReadonlyMatrix'

/** The rows, frozen with the matrix that holds them: a write to either throws. */
export function frozenMatrix(rows: number[][]): ReadonlyMatrix {
  rows.forEach(Object.freeze)
  return Object.freeze(rows)
}
