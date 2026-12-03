import type { TaskDefinitions } from './TaskDefinitions'

/**
 * The name that {@link TaskDefinitions} had in version 1.
 *
 * @deprecated Use {@link TaskDefinitions}.
 */
export type TaskMap<TaskNames extends string, T = Record<string, unknown>> = TaskDefinitions<TaskNames, T>
