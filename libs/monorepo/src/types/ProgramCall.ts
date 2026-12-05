import type { RunTarget } from '@bemoje/run/RunTarget'

/** What `run` of `@bemoje/run` starts, with its arguments, and the same as a person types it, to print. */
export type ProgramCall = {
  /** What `run` starts: `{ packageManager: 'yarn' }`, a program. */
  readonly target: RunTarget
  /** Its arguments, each as it reaches the program. */
  readonly args: readonly string[]
  /** As a person types it, to print. Never run: words with spaces in it are not quoted. */
  readonly typed: string
}
