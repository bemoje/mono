import { choosePathsForToolCommandLine } from '../lib/choosePathsForToolCommandLine'
import { dashChars } from './dashChars'
import { defineTask } from '@bemoje/tasks/defineTask'
import { describeFailedRun } from '../lib/describeFailedRun'
import { emptyFiles } from './emptyFiles'
import { indexTs } from './indexTs'
import { install } from './install'
import { missingDependencies } from './missingDependencies'
import { prettier } from './prettier'
import { readme } from './readme'
import { repoGlobsOf } from '../lib/repoGlobs'
import { runNpmBin } from '@bemoje/run/runNpmBin'
import { withTaskCode } from '../lib/withTaskCode'
import { workspaceImports } from './workspaceImports'

/**
 * ESLint, started as the program itself (its `bin`): lints the files that a change affects, the changed files and
 * every file that imports one (ESLint lints with types, so a file's result depends on what it imports). Errors only: a
 * warning does not fail. With fix, it fixes what it can, and fails when an error is left. Without ESLint's own cache,
 * which skips a file whose own content is as it was, also when the file is named: the record of the run decides what
 * is linted. Every argument ESLint gets is here, but those given after `--` (`toolArgs`).
 */
export const eslint = defineTask({
  name: 'eslint',
  alias: 'l',
  summary: 'Lint with ESLint, errors only.',
  description: [
    'Runs eslint --quiet on the changed files and what imports them.',
    'With --fix, fix what it can (eslint --fix).',
  ],
  inputFiles: ({ root }) => {
    return repoGlobsOf(root).eslint.files
  },
  configFiles: withTaskCode(import.meta.url, (root) => {
    return repoGlobsOf(root).eslint.config
  }),
  fixable: {
    outputFiles: ({ root }) => {
      return repoGlobsOf(root).eslint.files
    },
    after: [install, prettier, emptyFiles, dashChars, indexTs, workspaceImports, missingDependencies, readme],
  },
  granularity: 'related',
  isSafeToKill: true,
  timeoutMs: 15 * 60_000,
  takesToolArgs: true,
  run: async ({ root, log, stopSignal, isFix, isEverything, files, toolArgs }) => {
    // Given no path, ESLint lints every file
    const chosen = choosePathsForToolCommandLine(files, isEverything)
    if (!chosen) {
      return
    }
    const args = [...(isFix ? ['--fix'] : ['--quiet']), ...toolArgs]
    log.log(`eslint ${args.join(' ')}${chosen.said}`)

    const result = await runNpmBin('eslint', [...args, ...chosen.paths], {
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
