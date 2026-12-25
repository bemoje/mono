/** A fixture of the task runner's tests: the logic of a task, a plain function (P1 to P4). */
import fs from 'node:fs/promises'
import path from 'node:path'

/**
 * Writes the summary of `topic` to `<dir>/out/summary-<topic>.txt`: its word count and the extra words given. Fails
 * while `<dir>/in/refuse-summary` exists, so that a test can make it fail and then go on from the failure.
 */
export async function publishSummary(
  topic: string,
  extra: string[],
  options: { dir: string; loud: boolean }
): Promise<string> {
  const refuse = await fs.stat(path.join(options.dir, 'in', 'refuse-summary')).then(
    () => true,
    () => false
  )
  if (refuse) {
    throw new Error(`the summary of ${topic} is refused while in/refuse-summary exists`)
  }
  const count = (await fs.readFile(path.join(options.dir, 'out', `count-${topic}.txt`), 'utf8')).trim()
  const line = `${topic}: ${count} words${extra.length ? ` (${extra.join(', ')})` : ''}`
  const summary = options.loud ? line.toUpperCase() : line
  await fs.writeFile(path.join(options.dir, 'out', `summary-${topic}.txt`), `${summary}\n`)
  return summary
}
