import { choosePathsForToolCommandLine } from '../lib/choosePathsForToolCommandLine'
import { defineTask } from '@bemoje/tasks/defineTask'
import { describeFailedRun } from '../lib/describeFailedRun'
import { fixDashChars } from './fixDashChars'
import { fixEmptyFiles } from './fixEmptyFiles'
import { fixIndexTs } from './fixIndexTs'
import { fixMissingDependencies } from './fixMissingDependencies'
import { fixWorkspaceImports } from './fixWorkspaceImports'
import { install } from './install'
import { repoGlobsOf } from '../lib/repoGlobs'
import { runNpmBin } from '@bemoje/run/runNpmBin'
import { withTaskCode } from '../lib/withTaskCode'

/**
 * ESLint, started as the program itself (its `bin`): lints the files that a change affects, the changed files and
 * every file that imports one (ESLint lints with types, so a file's result depends on what it imports). Errors only: a
 * warning does not fail. With fix, it fixes what it can, and fails when an error is left. Without ESLint's own cache,
 * which skips a file whose own content is as it was, also when the file is named: the record of the run decides what
 * is linted. Every argument ESLint gets is here.
 */
export const eslint = defineTask({
  name: 'eslint',
  description:
    'Lint with ESLint, errors only (eslint --quiet), the changed files and what imports them; with --fix, fix what it can (eslint --fix).',
  inputFiles: ({ root }) => repoGlobsOf(root).eslint.files,
  configFiles: withTaskCode(import.meta.url, (root) => repoGlobsOf(root).eslint.config),
  fixable: {
    outputFiles: ({ root }) => repoGlobsOf(root).eslint.files,
    after: [install, fixEmptyFiles, fixDashChars, fixIndexTs, fixWorkspaceImports, fixMissingDependencies],
  },
  granularity: 'related',
  isSafeToKill: true,
  timeoutMs: 15 * 60_000,
  run: async ({ root, log, stopSignal, isFix, isEverything, files }) => {
    // Given no path, ESLint lints every file
    const chosen = choosePathsForToolCommandLine(files, isEverything)
    if (!chosen) {
      return
    }
    const mode = isFix ? ['--fix'] : ['--quiet']
    log.log(`eslint ${mode.join(' ')}${chosen.said}`)

    const result = await runNpmBin('eslint', [...mode, ...chosen.paths], {
      cwd: root,
      cancelSignal: stopSignal,
      reject: false,
      onLine: log.line,
    })
    if (result.failed) {
      throw new Error(`eslint ${describeFailedRun(result)}`)
    }
  },
})
