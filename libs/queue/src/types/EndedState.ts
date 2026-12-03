import type { TaskState } from './TaskState'

/** The states a node ends in. */
export type EndedState = Extract<TaskState, 'passed' | 'failed' | 'skipped' | 'not run' | 'stopped'>
