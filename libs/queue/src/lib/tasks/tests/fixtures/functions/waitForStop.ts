/** A fixture of the task runner's tests: the logic of a task, a plain function (P1 to P4). */
import { setTimeout } from 'node:timers/promises'
import { taskStopSignal } from '../../../../../../tools/tasks'

/** Waits `ms`, or until the run asks it to stop (where stopping is safe: anywhere, here). */
export async function waitForStop(options: { ms: number }): Promise<string> {
  const signal = taskStopSignal()
  try {
    await setTimeout(options.ms, undefined, { signal })
    return 'waited'
  } catch {
    throw new Error('stopped when asked')
  }
}
