import joinSafe from '../internal/joinSafe'

/**
 * Join paths starting from process.cwd()
 *
 * @example ```ts
 * // equivalent to:
 * path.join(process.cwd(), ...p)
 * ```
 */
export function cwd(...p: string[]) {
  return joinSafe(process.cwd(), ...p)
}
