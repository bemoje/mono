import { stopContext } from './internal/stopContext'

/**
 * Runs the callback for each value, awaiting each before the next is read. After `ctx.stop()` no callback starts and
 * the input is read no further.
 */
export async function forEachAsyncIterable<T>(
  iterable: AsyncIterable<T>,
  callback: (value: T, index: number, ctx: { stop: () => void }) => void | PromiseLike<void>
): Promise<void> {
  const { ctx, isStopped } = stopContext()
  let index = 0
  for await (const value of iterable) {
    await callback(value, index++, ctx)
    if (isStopped()) {
      return
    }
  }
}
