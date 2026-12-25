import { AsyncDependencyQueue } from '@bemoje/queue/AsyncDependencyQueue'
import type { TaskDefinitions } from '@bemoje/queue/TaskDefinitions'
import type { Workspace } from '../workspaces/Workspace'
import type { WorkspaceTaskReport } from './WorkspaceTaskReport'
import type { WorkspaceTasksOptions } from './WorkspaceTasksOptions'
import { getWorkspaceDependencyClosure } from '../workspaces/getWorkspaceDependencyClosure'

// What a task resolves with when its result counts as a failure: thrown, so that the queue sees a failure
class FailedResult {
  constructor(readonly result: unknown) {}
}

/**
 * Runs a task for each workspace in this process, up to `concurrency` at a time, and resolves when all have ended,
 * with what became of each, in the order of the workspaces.
 * With `dependenciesFirst` the dependencies are followed through the whole repo (`getWorkspaces`), so a task also waits
 * for a given workspace that it depends on through one that is not given. A task that fails never makes it reject.
 *
 * @throws {Error} If the workspaces depend on each other in a cycle, with `dependenciesFirst`.
 */
export async function runWorkspaceTasks<R>(
  workspaces: readonly Workspace[],
  task: (workspace: Workspace) => Promise<R>,
  options: WorkspaceTasksOptions<R> = {}
): Promise<WorkspaceTaskReport<R>[]> {
  if (!workspaces.length) {
    return []
  }
  const { concurrency = 10, dependenciesFirst = false, stopAfterFailure = false, isFailure } = options
  const names = new Set(
    workspaces.map((ws) => {
      return ws.name
    })
  )
  const dependenciesOf = (workspace: Workspace) => {
    return dependenciesFirst
      ? getWorkspaceDependencyClosure(workspace, ['dependencies', 'peerDependencies', 'optionalDependencies'])
          .map((ws) => {
            return ws.name
          })
          .filter((name) => {
            return names.has(name) && name !== workspace.name
          })
      : []
  }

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
