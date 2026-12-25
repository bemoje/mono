/** A fixture of the task runner's tests: the logic of a task, a plain function (P1 to P4). */

/** Keeps its thread busy for `ms`, looking at nothing: only ending its worker stops it. */
export function spinOn(options: { ms: number }): string {
  const until = Date.now() + options.ms
  while (Date.now() < until) {
    // busy
  }
  return 'spun'
}
