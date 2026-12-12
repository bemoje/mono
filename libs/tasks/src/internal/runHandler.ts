import type { RunControl } from '@bemoje/queue/RunControl'
import type { TaskContext } from '../types/TaskContext'
import formatDuration from './formatDuration'

/**
 * Runs a task's `run` with a stop signal of its own, which is aborted when the queue asks it to stop or ends it, and
 * past its `timeoutMs`. Resolves when it passed; rejects with what it threw, at once when the queue ends it (`it was
 * ended`), and past its `timeoutMs` (`took longer than ...`). In the last two, its `run` may go on: `track` is given
 * it, to know when it has ended.
 *
 * A run that returns after its stop signal was aborted has not done all its work: that rejects too. When the queue
 * asked it to stop before it began, its `run` is not started.
 */
export default async function runHandler(options: {
  readonly run: (context: TaskContext) => void | Promise<void>
  readonly context: Omit<TaskContext, 'stopSignal'>
  readonly control: RunControl
  readonly timeoutMs: number | undefined
  readonly track: (handler: Promise<unknown>) => void
}): Promise<void> {
  const { control, timeoutMs } = options
  if (control.stopSignal.aborted || control.killSignal.aborted) {
    throw new Error('the run stopped before it started')
  }
  const controller = new AbortController()
  const abort = () => {
    return controller.abort()
  }
  const cleanups: (() => void)[] = []
  const listen = (signal: AbortSignal, listener: () => void) => {
    signal.addEventListener('abort', listener)
    cleanups.push(() => {
      return signal.removeEventListener('abort', listener)
    })
  }
  listen(control.stopSignal, abort)
  listen(control.killSignal, abort)
  const handler = Promise.resolve().then(() => {
    return options.run({ ...options.context, stopSignal: controller.signal })
  })
  options.track(handler)
  const ends: Promise<unknown>[] = [
    handler,
    new Promise((_resolve, reject) => {
      return listen(control.killSignal, () => {
        return reject(new Error('it was ended'))
      })
    }),
  ]
  if (timeoutMs !== undefined) {
    ends.push(
      new Promise((_resolve, reject) => {
        const timer = setTimeout(() => {
          abort()
          reject(new Error(`took longer than ${formatDuration(timeoutMs)}`))
        }, timeoutMs)
        cleanups.push(() => {
          return clearTimeout(timer)
        })
      })
    )
  }
  try {
    await Promise.race(ends)
  } finally {
    cleanups.forEach((cleanup) => {
      return cleanup()
    })
  }
  if (controller.signal.aborted) {
    throw new Error('it returned after it was asked to stop')
  }
}
