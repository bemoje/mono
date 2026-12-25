/** A fixture of the task runner's tests: the logic of a task, a plain function (P1 to P4). */
import fs from 'node:fs/promises'
import path from 'node:path'

/** Writes a count of 99 for `topic`, which its task does not declare it writes. */
export async function sneakyCount(topic: string, options: { dir: string }): Promise<void> {
  await fs.mkdir(path.join(options.dir, 'out'), { recursive: true })
  await fs.writeFile(path.join(options.dir, 'out', `count-${topic}.txt`), '99\n')
}
