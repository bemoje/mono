import type { ReadonlyMatrix } from './internal/ReadonlyMatrix'
import { matEvery } from './matEvery'

/** Whether every value is zero. */
export function matIsZeroMatrix(matrix: ReadonlyMatrix): boolean {
  return matEvery(matrix, (value) => {
    return value === 0
  })
}
