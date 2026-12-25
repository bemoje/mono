/** A fixture of the task runner's tests: the logic of a task, a plain function (P1 to P4). */
import fs from 'node:fs/promises'
import path from 'node:path'

/** Copies `<dir>/out/count-<topic>.txt` to `<dir>/out/copy-<topic>.txt`. */
export async function copyCount(topic: string, options: { dir: string }): Promise<string> {
  const count = await fs.readFile(path.join(options.dir, 'out', `count-${topic}.txt`), 'utf8')
  await fs.writeFile(path.join(options.dir, 'out', `copy-${topic}.txt`), count)
  return count.trim()
}
