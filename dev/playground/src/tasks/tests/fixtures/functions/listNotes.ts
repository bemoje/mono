/** A fixture of the task runner's tests: the logic of a task, a plain function (P1 to P4). */
import fs from 'node:fs/promises'
import path from 'node:path'

/** Writes how many notes the notes index holds to `<dir>/out/note-list.txt`, and returns it. */
export async function listNotes(options: { dir: string }): Promise<number> {
  const index = await fs.readFile(path.join(options.dir, 'notes-index.txt'), 'utf8').catch(() => '')
  const noteCount = index.split('\n').filter(Boolean).length
  await fs.mkdir(path.join(options.dir, 'out'), { recursive: true })
  await fs.writeFile(path.join(options.dir, 'out', 'note-list.txt'), `${noteCount} notes\n`)
  return noteCount
}
