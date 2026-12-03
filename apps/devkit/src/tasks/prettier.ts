import { defineTask } from '@bemoje/tasks/defineTask'
import { eslint } from './eslint'
import { fixDashChars } from './fixDashChars'
import { fixEmptyFiles } from './fixEmptyFiles'
import { fixIndexTs } from './fixIndexTs'
import { fixMissingDependencies } from './fixMissingDependencies'
import { fixWorkspaceImports } from './fixWorkspaceImports'
import { install } from './install'
import { repoGlobsOf } from '../lib/repoGlobs'
import { runScriptForTask } from '../lib/runForTask'
import { withTaskCode } from '../lib/withTaskCode'

/**
 * `yarn prettier-check`: checks that the changed files are formatted, each on its own. With fix, `yarn prettier-fix`:
 * it formats them, the last of the fixers, so what the others wrote is formatted.
 */
export const prettier = defineTask({
  name: 'prettier',
  description:
    'Check that the changed files are formatted with Prettier (yarn prettier-check); with --fix, format them (yarn prettier-fix).',
  inputFiles: ({ root }) => repoGlobsOf(root).prettier.files,
  configFiles: withTaskCode(import.meta.url, (root) => repoGlobsOf(root).prettier.config),
  fixable: {
    outputFiles: ({ root }) => repoGlobsOf(root).prettier.files,
    after: [install, fixEmptyFiles, fixDashChars, fixIndexTs, fixWorkspaceImports, fixMissingDependencies, eslint],
  },
  granularity: 'file',
  isSafeToKill: true,
  timeoutMs: 10 * 60_000,
  run: (context) => {
    const name = context.isFix ? 'prettier-fix' : 'prettier-check'
    return runScriptForTask([`${name}:files`], context, context.isEverything ? undefined : context.files, [name])
  },
})
