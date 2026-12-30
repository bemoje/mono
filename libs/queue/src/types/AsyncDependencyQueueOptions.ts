import type { TaskDefinitions } from './TaskDefinitions'
import type { TaskReport } from './TaskReport'

/** What a queue is made with: its tasks, how many run at once, and what it tells as they run. */
export interface AsyncDependencyQueueOptions<TaskNames extends string> {
  /** How many tasks run at once. */
  concurrency: number
  /** Every task of the queue, by name. */
  taskDefinitions: TaskDefinitions<TaskNames>
  /** After a failure, go on with what does not need the failed one, instead of starting nothing new. */
  keepGoing?: boolean
  /** How long a node stopped with `'signal'` is given before it is ended. Default: 10 seconds. */
  stopGracePeriodMs?: number
  /**
   * How long a node that was ended is given to be gone before the run ends saying it does not stop. Default: 5 seconds.
   */
  killGracePeriodMs?: number
  /** A task's name as the messages show it. Default: the name. */
  displayNameOf?: (name: TaskNames) => string
  /** Told every change of a node's state. */
  onStateChange?: (name: TaskNames, report: Readonly<TaskReport>) => void
  /** Told the names of the tasks that an invalidation invalidated, before they run again. */
  onInvalidate?: (names: readonly TaskNames[]) => void
}
