import { iteratorOf } from './iteratorOf'
import { stopContext } from './stopContext'

/**
 * Runs the callback for each entry and gives what each gave, at its index. An entry is read only when its callback
 * can start: in order, at most as many at once as the concurrency limit, the next when one finishes. With no limit
 * all are read and started at once. Once a callback calls for a stop, none starts: the results are those of the
 * entries started. Once one rejects or throws, none starts and the result rejects with the first rejection. The
 * entries are then closed.
 */
export async function mapConcurrently<T, R>(
  entries: Iterable<readonly [index: number, value: T]>,
  callback: (value: T, index: number, ctx: { stop: () => void }) => R | PromiseLike<R>,
  options?: { concurrency?: number }
): Promise<R[]> {
  const concurrency = options?.concurrency ?? Infinity
  assertConcurrency(concurrency)
  const { ctx, isStopped } = stopContext()
  const iterator = iteratorOf(entries)
  const results: R[] = []
  const work = async () => {
    try {
      for (const [index, value] of iterator) {
        results[index] = await callback(value, index, ctx)
        if (isStopped()) {
          return
        }
      }
    } finally {
      // A worker ends only when nothing more is to start: all is read, a
      // callback stopped it, or one failed
      ctx.stop()
    }
  }
  const workers: Promise<void>[] = []
  while (!isStopped() && workers.length < concurrency) {
    workers.push(work())
  }
  await Promise.all(workers)
  return results
}

function assertConcurrency(concurrency: number): void {
  if (concurrency === Infinity || (Number.isInteger(concurrency) && concurrency > 0)) {
    return
  }
  throw new RangeError(`concurrency must be a whole number above 0, or Infinity, got ${concurrency}.`)
}
