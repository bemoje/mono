/** A fixture of the task runner's tests: the logic of a task, a plain function (P1 to P4). */

/** Ends its process with `code`: under the runner, only its own worker. */
export function exitEarly(options: { code: number }): void {
  process.exit(options.code)
}
