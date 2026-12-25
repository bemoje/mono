/** A fixture of the task runner's tests: the logic of a task, a plain function (P1 to P4). */
import fs from 'node:fs/promises'
import path from 'node:path'
import { setTimeout } from 'node:timers/promises'
import { taskStopSignal } from '../../../../../../tools/tasks'

/**
 * Keeps the logbook `<dir>/out/logbook.txt` open for `ms`, or until the run asks it to stop; then takes a while to
 * close it (`closingMs`, by default half a second), and writes how it was closed.
 */
export async function closeLogbook(options: { dir: string; ms: number }, closingMs = 500): Promise<string> {
  const signal = taskStopSignal()
  await fs.mkdir(path.join(options.dir, 'out'), { recursive: true })
  const wasAskedToStop = await setTimeout(options.ms, false, { signal }).catch(() => true)
  await setTimeout(closingMs)
  const closing = wasAskedToStop ? 'closed when asked to stop' : 'closed in time'
  await fs.writeFile(path.join(options.dir, 'out', 'logbook.txt'), `${closing}\n`)
  return closing
}
