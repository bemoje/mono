import type { TaskDefinition } from './TaskDefinition'

/** A map of task definitions by name. If T is not provided, it will not be used. */
export type TaskDefinitions<TaskNames extends string, T = Record<string, unknown>> = {
  [K in TaskNames]: TaskDefinition<TaskNames, K> & T
}
