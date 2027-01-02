/**
 * Runs `work` inside the `middleware`, of which the first is outermost, and resolves to what `work` returned. When a
 * middleware does not call its second parameter, the run ends there, and the result is undefined.
 *
 * @throws When a middleware calls its second parameter twice.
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
