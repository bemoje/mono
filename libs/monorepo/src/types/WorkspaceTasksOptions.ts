import type { Workspace } from '../Workspace'

/** The options of `runWorkspaceTasks`. */
export interface WorkspaceTasksOptions<R> {
  /** How many tasks run at once. Default: 10. */
  concurrency?: number
  /**
   * A workspace starts only when the given ones it depends on are done: through its dependencies, peerDependencies
   * and optionalDependencies, however deep. Without it the order does not matter.
   */
  dependenciesFirst?: boolean
  /** After a failure nothing new is started. Without it every other task still runs. */
  stopAfterFailure?: boolean
  /** Whether a task's result counts as a failure. A task that throws always does. */
  isFailure?: (result: R) => boolean
  /**
   * The workspaces that dependencies are followed through, so that a workspace waits for one it depends on through a
   * workspace that is not given. Default: the given ones.
   */
  workspaces?: Workspace[]
}
