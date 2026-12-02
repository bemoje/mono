import { REPO_GLOBS } from '../lib/repoGlobs'
import { defineTask } from '@bemoje/tasks/defineTask'
import { eslintFix } from './eslintFix'
import { runYarnForTask } from '../lib/runYarnForTask'
import { withTaskCode } from '../lib/withTaskCode'

/**
 * `yarn prettier-fix`: formats the changed files, each on its own. The last of the fixers: what the others wrote is
 * formatted.
 */
export const prettierFix = defineTask({
  name: 'prettier-fix',
  description: 'Format with Prettier (yarn prettier-fix), the changed files. The last of the fixers.',
  dependsOn: [eslintFix],
  inputFiles: REPO_GLOBS.prettierFiles,
  configFiles: withTaskCode(import.meta.url, REPO_GLOBS.prettierConfig),
  outputFiles: REPO_GLOBS.prettierFiles,
  granularity: 'file',
  timeoutMs: 10 * 60_000,
  run: (context) =>
    runYarnForTask(['prettier-fix:files'], context, context.isEverything ? undefined : context.files, [
      'prettier-fix',
    ]),
})
