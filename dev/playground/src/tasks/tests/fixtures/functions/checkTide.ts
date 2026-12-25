/** A fixture of the task runner's tests: the logic of a task, a plain function (P1 to P4). */
import fs from 'node:fs/promises'
import path from 'node:path'

/** Reads the tide from somewhere no hash sees (here: it counts its own runs) and writes it to `<dir>/out/tide.txt`. */
export async function checkTide(options: { dir: string }): Promise<number> {
  const file = path.join(options.dir, 'out', 'tide.txt')
  const before = Number((await fs.readFile(file, 'utf8').catch(() => '0')).trim())
  await fs.mkdir(path.dirname(file), { recursive: true })
  await fs.writeFile(file, `${before + 1}\n`)
  return before + 1
}
