import { AsyncDependencyQueue } from '@bemoje/queue/AsyncDependencyQueue'
import type { TaskDefinitions } from '@bemoje/queue/types'
import type { Workspace } from '../workspace/Workspace'
import { getWorkspaceDependencyClosure } from '../workspace/getWorkspaceDependencyClosure'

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

/** What became of the task of one workspace. */
export type WorkspaceTaskReport<R> =
  | { workspace: Workspace; state: 'done'; result: R }
  | { workspace: Workspace; state: 'failed'; result?: R; error?: unknown }
  | { workspace: Workspace; state: 'not started'; reason: string }

// What a task resolves with when its result counts as a failure: thrown, so that the queue sees a failure
class FailedResult {
  constructor(readonly result: unknown) {}
}

/**
 * Runs a task for each workspace in this process, up to `concurrency` at a time, and resolves when all have ended,
 * with what became of each, in the order of the workspaces. A task that fails never makes it reject.
 *
 * @throws {Error} If the workspaces depend on each other in a cycle, with `dependenciesFirst`.
 */
export async function runWorkspaceTasks<R>(
  workspaces: Workspace[],
  task: (workspace: Workspace) => Promise<R>,
  options: WorkspaceTasksOptions<R> = {}
): Promise<WorkspaceTaskReport<R>[]> {
  if (!workspaces.length) {
    return []
  }
  const { concurrency = 10, dependenciesFirst = false, stopAfterFailure = false, isFailure } = options
  const names = new Set(workspaces.map((ws) => ws.name))
  const dependenciesOf = (workspace: Workspace) =>
    dependenciesFirst
      ? getWorkspaceDependencyClosure(workspace, options.workspaces ?? workspaces, [
          'dependencies',
          'peerDependencies',
          'optionalDependencies',
        ])
          .map((ws) => ws.name)
          .filter((name) => names.has(name) && name !== workspace.name)
      : []

  const taskDefinitions: TaskDefinitions<string> = {}
  for (const workspace of workspaces) {
    taskDefinitions[workspace.name] = {
      dependencies: dependenciesOf(workspace),
      run: async () => {
        const result = await task(workspace)
        if (isFailure?.(result)) {
          throw new FailedResult(result)
        }
        return result
      },
    }
  }
  const { taskReports } = await new AsyncDependencyQueue({
    concurrency,
    taskDefinitions,
    keepGoing: !stopAfterFailure,
  }).run()

  return workspaces.map((workspace): WorkspaceTaskReport<R> => {
    const report = taskReports.get(workspace.name)!
    if (report.state === 'passed') {
      return { workspace, state: 'done', result: report.result as R }
    }
    if (report.state === 'failed') {
      const thrown = report.thrownError
      return thrown instanceof FailedResult
        ? { workspace, state: 'failed', result: thrown.result as R }
        : { workspace, state: 'failed', error: thrown }
    }
    // Nothing else is left at the end: no task is skipped or stopped here, and the queue says why one was not run
    return { workspace, state: 'not started', reason: report.reason! }
  })
}
