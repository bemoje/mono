import type { ReadonlyMatrix } from './internal/ReadonlyMatrix'
import { matEvery } from './matEvery'

/** Calls the callback for each value, row by row, until it returns `false`. */
export function matForEach(
  matrix: ReadonlyMatrix,
  callback: (value: number, row: number, col: number) => void | boolean
): void {
  matEvery(matrix, (value, row, col) => {
    return callback(value, row, col) !== false
  })
}
