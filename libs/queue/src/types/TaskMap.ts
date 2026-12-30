import type { TaskDefinitions } from './TaskDefinitions'

/**
 * The name that the map of task definitions had in version 1.
 *
 * @deprecated Use the type it stands for.
 */
export type TaskMap<TaskNames extends string, T = Record<string, unknown>> = TaskDefinitions<TaskNames, T>
