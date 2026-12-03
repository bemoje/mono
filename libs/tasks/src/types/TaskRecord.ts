import type { TaskRecordEntry } from './TaskRecordEntry'

/** The record of a root: the entry of each task that passed, by name. */
export type TaskRecord = {
  readonly passed: Readonly<Record<string, TaskRecordEntry>>
}
