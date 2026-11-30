/** A fixture of the task runner's tests: the logic of a task, a plain function (P1 to P4). */
import fs from 'node:fs/promises'
import path from 'node:path'

/** Deletes `<dir>/out/` and everything in it. */
export async function clearOutput(options: { dir: string }): Promise<void> {
  await fs.rm(path.join(options.dir, 'out'), { recursive: true, force: true })
}
