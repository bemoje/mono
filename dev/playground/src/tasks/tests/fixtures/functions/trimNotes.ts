/** A fixture of the task runner's tests: the logic of a task, a plain function (P1 to P4). */
import fs from 'node:fs/promises'
import path from 'node:path'

/**
 * Trims the spaces at the end of every line of the notes on `topic`, `<dir>/in/<topic>.txt`, in place, as a formatter
 * does; writes the file only when that changes it. Returns whether it changed it.
 */
export async function trimNotes(topic: string, options: { dir: string }): Promise<boolean> {
  const file = path.join(options.dir, 'in', `${topic}.txt`)
  const text = await fs.readFile(file, 'utf8')
  const trimmed = text.replaceAll(/[ \t]+$/gm, '')
  if (trimmed === text) {
    return false
  }
  await fs.writeFile(file, trimmed)
  return true
}
