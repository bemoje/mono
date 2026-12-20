/**
 * The callback, until a call of it rejects: a call after that starts nothing and gives the rejected promise. With a
 * `concurrency`, no callback starts once the result is known to reject.
 */
export function untilRejected<A extends unknown[], R>(
  callback: (...args: A) => Promise<R>
): (...args: A) => Promise<R> {
  let rejected: Promise<R> | undefined
  return (...args) => {
    if (rejected) {
      return rejected
    }
    const result = callback(...args)
    void result.catch(() => {
      rejected ??= result
    })
    return result
  }
}
