import type { TaskFileHashes } from '../files/TaskFileHashes'

/**
 * What the record keeps of a task's last pass: when, and the hashes of its files. An input file's hash is the one it
 * read; that of a file it writes itself, and of every output file, the one after it ran.
 */
export type TaskRecordEntry = TaskFileHashes & {
  /** When it passed, in milliseconds since 1970 (`Date.now()`). */
  readonly passedAtMs: number
}

/** The record of a root: the entry of each task that passed, by name. */
export type TaskRecord = {
  readonly passed: Readonly<Record<string, TaskRecordEntry>>
}
