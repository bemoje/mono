import type { TaskDefinition } from './TaskDefinition'

/** A definition as the queue holds it, whichever task it is of: every task definition of the map is one. */
export type StoredTaskDefinition<TaskNames extends string> = Omit<
  TaskDefinition<TaskNames, never>,
  'dependencies' | 'runsAfterEndOf'
> & {
  dependencies: readonly TaskNames[]
  runsAfterEndOf?: readonly TaskNames[]
}
