import { defineTask } from '@bemoje/tasks/defineTask'
import { eslintFix } from './eslintFix'
import { repoGlobsOf } from '../lib/repoGlobs'
import { runScriptForTask } from '../lib/runForTask'
import { withTaskCode } from '../lib/withTaskCode'

/**
 * `yarn prettier-fix`: formats the changed files, each on its own. The last of the fixers: what the others wrote is
 * formatted.
 */
export const prettierFix = defineTask({
  name: 'prettier-fix',
  description: 'Format with Prettier (yarn prettier-fix), the changed files. The last of the fixers.',
  dependsOn: [eslintFix],
  inputFiles: ({ root }) => repoGlobsOf(root).prettier.files,
  configFiles: withTaskCode(import.meta.url, (root) => repoGlobsOf(root).prettier.config),
  outputFiles: ({ root }) => repoGlobsOf(root).prettier.files,
  granularity: 'file',
  timeoutMs: 10 * 60_000,
  run: (context) =>
    runScriptForTask(['prettier-fix:files'], context, context.isEverything ? undefined : context.files, [
      'prettier-fix',
    ]),
})
