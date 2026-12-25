/** A fixture of the task runner's tests: the logic of a task, a plain function (P1 to P4). */

/** Nothing: its task is part of a cycle, which the runner refuses before anything runs. */
export function cycleWest(): string {
  return 'west'
}
