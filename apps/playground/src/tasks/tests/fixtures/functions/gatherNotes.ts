/** A fixture of the task runner's tests: the logic of a task, a plain function (P1 to P4). */
import fs from 'node:fs/promises'
import path from 'node:path'

/** Copies the notes on `topic` from `<dir>/in/<topic>.txt` (or one line, when there are none) to `<dir>/out/`. */
export async function gatherNotes(topic: string, options: { dir: string }): Promise<{ lines: number }> {
  const from = path.join(options.dir, 'in', `${topic}.txt`)
  const text = await fs.readFile(from, 'utf8').catch(() => `notes on ${topic}\n`)
  await fs.mkdir(path.join(options.dir, 'out'), { recursive: true })
  await fs.writeFile(path.join(options.dir, 'out', `notes-${topic}.txt`), text)
  return { lines: text.split('\n').filter(Boolean).length }
}
