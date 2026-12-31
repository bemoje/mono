/** How a run of steps says what they do. */
export type StepReport = {
  /** Runs a step, and says how it ended: it failed when it throws or sets an exit code. */
  readonly step: (line: string, run: () => Promise<unknown>) => Promise<void>
  /** Says that every step passed, the run having started at this time, in milliseconds. */
  readonly passed: (started: number) => void
}
