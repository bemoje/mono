/**
 * Run `work` inside the middleware given, the first outermost, and give what `work` returned: undefined when a
 * middleware did not call the next it was given, which ends the run there. A second such call by one middleware
 * throws.
 */
export async function runMiddleware<Context>(
  middleware: readonly ((ctx: Context, next: () => Promise<unknown>) => unknown)[],
  ctx: Context,
  work: () => Promise<unknown>
): Promise<unknown> {
  let result: unknown

  const run = async (index: number): Promise<unknown> => {
    if (index === middleware.length) {
      result = await work()
      return result
    }
    let called = false
    await middleware[index](ctx, async () => {
      if (called) {
        throw new Error('next() called more than once')
      }
      called = true
      return await run(index + 1)
    })
    return result
  }

  return await run(0)
}
