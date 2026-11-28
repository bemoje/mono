/** A fixture of the task runner's tests: the logic of a task, a plain function (P1 to P4). */

/** Says the start is fresh: what it depends on (clearing the output) has run. */
export function freshStart(options: { dir: string }): string {
  return `fresh start in ${options.dir}`
}
