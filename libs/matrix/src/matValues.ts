import type { ReadonlyMatrix } from './internal/ReadonlyMatrix'

/** The values, row by row. */
export function* matValues(matrix: ReadonlyMatrix): Generator<number> {
  for (const values of matrix) {
    yield* values
  }
}
