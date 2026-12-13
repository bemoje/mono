import type { TaskEndState } from './TaskEndState'

/** What became of one task of a run. */
export type TaskRunReport = {
  readonly name: string
  readonly state: TaskEndState
  /**
   * Why, when that is not plain: why it was skipped, not run or stopped, and for a failure the message of what it
   * threw (`took longer than 30 s` for one past its `timeoutMs`).
   */
  readonly reason?: string
  /** How long its last run took, in milliseconds. */
  readonly durationMs?: number
  /** What its `run` threw, when it failed or was stopped. */
  readonly thrownError?: unknown
  /** How many times it ran again in this run: invalidated by a writer of its round, or in a later round. */
  readonly rerunCount: number
}
