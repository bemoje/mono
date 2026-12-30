import { isLen2 } from './isLen2'
import type * as example from '../examples/isIntRange.example'

/**
 * Determine whether the input is an array of two integers in ascending order.
 *
 * @see {@link example}
 */
export const isIntRange = (v: unknown): boolean => {
  if (!Array.isArray(v) || !isLen2(v)) {
    return false
  }

  // Check if both elements are integers, and in ascending order (equal values allowed)
  const [first, second] = v
  return Number.isInteger(first) && Number.isInteger(second) && first <= second
}
