import type { RunnerInvocation } from '../../../../../tools/tasks/runner'
import type { TaskResult } from '../../../../../tools/tasks/runner'
import { createRunner } from '../../../../../tools/tasks/runner'
/**
 * A fixture of the task runner's tests, and the working example the README points to: how a repository makes its own
 * runner. It hands in the type of its tasks' `metadata` (read and checked before anything starts), a wrapper around
 * every task's run (here a line before and after; a repository would start a database, load settings or time the
 * task), and where its tasks are.
 */
import path from 'node:path'
import { workerExecutor } from '../../../../../tools/tasks/workers'

/** What a task of this example repository may say of itself in its `metadata` field. */
export interface ExampleMetadata {
  /** The task talks to the database, so a real wrapper would make sure the database is running first. */
  readonly needsDatabase: boolean
}

/**
 * Reads a task's `metadata` as `ExampleMetadata`: none means it does not need the database; anything else is refused.
 */
export function readExampleMetadata(metadata: unknown, taskName: string): ExampleMetadata {
  if (metadata === undefined) {
    return { needsDatabase: false }
  }
  const needsDatabase: unknown =
    typeof metadata === 'object' && metadata !== null ? Reflect.get(metadata, 'needsDatabase') : undefined
  if (typeof needsDatabase !== 'boolean') {
    throw new TypeError(`${taskName}: metadata is { needsDatabase: boolean }, not ${JSON.stringify(metadata)}`)
  }
  return { needsDatabase }
}

/** This example repository's runner: `log` gets a line before and after every task's run. */
export function exampleRunner(rootFolder: string, log: string[]) {
  return createRunner({
    runnerName: 'example',
    taskFolders: [path.join(import.meta.dirname, 'tasks')],
    rootFolder,
    readMetadata: readExampleMetadata,
    // TypeScript task files in workers: the process is not started with --import tsx under Vitest
    createExecutor: () => workerExecutor({ execArgv: ['--import', 'tsx'] }),
    wrapper: async (
      invocation: RunnerInvocation<ExampleMetadata>,
      next: () => Promise<TaskResult>
    ): Promise<TaskResult> => {
      log.push(`start ${invocation.task.name}${invocation.metadata.needsDatabase ? ' (needs the database)' : ''}`)
      const result = await next()
      log.push(`end ${invocation.task.name}`)
      return result
    },
  })
}
