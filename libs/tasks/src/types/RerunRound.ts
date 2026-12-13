import type { RunNote } from './RunNote'

/** A round of a run after the first: the tasks that ran in it, and the writes of the round before that made it. */
export type RerunRound = {
  /** The tasks that ran in it (passed, failed or were stopped), in the order of the plan. */
  readonly tasks: readonly string[]
  /** Each file a task wrote in the round before after a task declared before it had read it. */
  readonly because: readonly RunNote[]
}
