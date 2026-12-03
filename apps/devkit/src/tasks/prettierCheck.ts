import { defineTask } from '@bemoje/tasks/defineTask'
import { repoGlobsOf } from '../lib/repoGlobs'
import { runYarnForTask } from '../lib/runYarnForTask'
import { withTaskCode } from '../lib/withTaskCode'

/** `yarn prettier-check`: checks that the changed files are formatted, each on its own. */
export const prettierCheck = defineTask({
  name: 'prettier-check',
  description: 'Check that the files are formatted with Prettier (yarn prettier-check), the changed files.',
  inputFiles: ({ root }) => repoGlobsOf(root).prettier.files,
  configFiles: withTaskCode(import.meta.url, (root) => repoGlobsOf(root).prettier.config),
  granularity: 'file',
  isSafeToKill: true,
  timeoutMs: 10 * 60_000,
  run: (context) =>
    runYarnForTask(['prettier-check:files'], context, context.isEverything ? undefined : context.files, [
      'prettier-check',
    ]),
})
