/** The `key` of each of `list`. */
export function valuesOf(list: readonly object[], key: string): unknown[] {
  return list.map((one) => {
    // The cast holds because any object can be read by a key: a key it has not gives undefined
    return (one as Record<string, unknown>)[key]
  })
}

/** The message of what `fn` throws with `args`; empty when it throws nothing. */
export function messageOf<Args extends unknown[]>(fn: (...args: Args) => unknown, ...args: Args): string {
  try {
    fn(...args)
    return ''
  } catch (error) {
    return error instanceof Error ? error.message : String(error)
  }
}
