/** A fixture of the task runner's tests: the logic of a task, a plain function (P1 to P4). */
import fs from 'node:fs/promises'
import path from 'node:path'

/** Appends a line to `<dir>/out/announced.txt`, so that a test sees that it ran and when. */
export async function announceDone(options: { dir: string }): Promise<void> {
  await fs.mkdir(path.join(options.dir, 'out'), { recursive: true })
  await fs.appendFile(path.join(options.dir, 'out', 'announced.txt'), 'done\n')
}
