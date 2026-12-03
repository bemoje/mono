import type { TaskState } from './TaskState'

/** What became of one task: its state, why, its result or what it threw, and when and how long it ran. */
export interface TaskReport {
  state: TaskState
  /** Why it is in its state, when that is not plain: skipped, not run, stopped, invalidated. */
  reason?: string
  /** What `run` returned, when it passed. */
  result?: unknown
  /** What `run` threw, when it failed or was stopped. */
  thrownError?: unknown
  /** When it last started, in milliseconds since 1970 (`Date.now()`). */
  startedAtMs?: number
  /** How long its last run took, in milliseconds. */
  durationMs?: number
  /** How many times it was invalidated and run again in this run. */
  rerunCount: number
}
