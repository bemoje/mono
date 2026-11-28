/** A fixture of the task runner's tests: the logic of a task, a plain function (P1 to P4). */
import fs from 'node:fs/promises'
import path from 'node:path'
import { noteArchiveFolder } from '../states/noteArchive'

/** Writes how many notes the note archive holds to `<dir>/out/archive-count.txt`, and returns it. */
export async function countArchive(options: { dir: string }): Promise<number> {
  const noteCount = await fs.readdir(noteArchiveFolder()).then(
    (names) => names.length,
    () => 0
  )
  await fs.mkdir(path.join(options.dir, 'out'), { recursive: true })
  await fs.writeFile(path.join(options.dir, 'out', 'archive-count.txt'), `${noteCount}\n`)
  return noteCount
}
