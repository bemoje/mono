import { defineTask } from '@bemoje/tasks/defineTask'
import { repoGlobsOf } from '../lib/repoGlobs'
import { runScriptForTask } from '../lib/runForTask'
import { withTaskCode } from '../lib/withTaskCode'

/**
 * `yarn test`: runs the test files that a change affects, those that changed and those that import a changed file,
 * directly or through others. All of them when everything is to be run.
 */
export const test = defineTask({
  name: 'test',
  description:
    'Run the tests (yarn test) that a change affects: the changed tests and those that import a changed file.',
  inputFiles: ({ root }) => repoGlobsOf(root).tests.files,
  configFiles: withTaskCode(import.meta.url, (root) => repoGlobsOf(root).tests.config),
  granularity: 'related',
  isSafeToKill: true,
  timeoutMs: 20 * 60_000,
  run: (context) => runScriptForTask(['test'], context, context.isEverything ? undefined : context.files),
})
