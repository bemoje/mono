/** A fixture of the task runner's tests: the logic of a task, a plain function (P1 to P4). */
import fs from 'node:fs/promises'
import path from 'node:path'

/** Counts the words of the gathered notes on `topic`, and writes the count to `<dir>/out/count-<topic>.txt`. */
export async function tallyWords(topic: string, options: { dir: string }): Promise<{ words: number }> {
  const text = await fs.readFile(path.join(options.dir, 'out', `notes-${topic}.txt`), 'utf8')
  const words = text.split(/\s+/).filter(Boolean).length
  await fs.writeFile(path.join(options.dir, 'out', `count-${topic}.txt`), `${words}\n`)
  return { words }
}
