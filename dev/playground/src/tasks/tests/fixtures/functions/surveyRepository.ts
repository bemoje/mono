/** A fixture of the task runner's tests: the logic of a task, a plain function (P1 to P4). */
import fs from 'node:fs'

/** How many files there are under `dir`, but in `.git` and `.cache`: it writes nothing. */
export function surveyRepository(options: { dir: string }): number {
  return fs
    .readdirSync(options.dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && !/[\\/]\.(?:git|cache)(?:[\\/]|$)/.test(`${entry.parentPath}/`)).length
}
