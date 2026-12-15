import { RepoFolder } from '@bemoje/monorepo/RepoFolder'
import { choosePathsForToolCommandLine } from '../lib/choosePathsForToolCommandLine'
import { defineTask } from '@bemoje/tasks/defineTask'
import { describeFailedRun } from '../lib/describeFailedRun'
import { install } from './install'
import { repoGlobsOf } from '../lib/repoGlobs'
import { runNpmBin } from '@bemoje/run/runNpmBin'
import { withTaskCode } from '../lib/withTaskCode'
import { eslint } from './eslint'
import { dashChars } from './dashChars'
import { emptyFiles } from './emptyFiles'
import { indexTs } from './indexTs'
import { missingDependencies } from './missingDependencies'
import { readme } from './readme'

/**
 * Prettier, started as the program itself (its `bin`: node runs its bin file, with no package manager, shell or script
 * of the root package.json between): checks that the changed files are formatted, each on its own. With fix it formats
 * them, after the other fixers and ESLint, so that none of them writes a file after it is formatted. Every argument
 * Prettier gets is here, but those given after `--` (`toolArgs`).
 */
export const prettier = defineTask({
  name: 'prettier',
  alias: 'prt',
  summary: 'Check that the changed files are formatted with Prettier.',
  description: 'With --fix, format them.',
  inputFiles: ({ root }) => {
    return repoGlobsOf(root).prettier.files
  },
  configFiles: withTaskCode(import.meta.url, (root) => {
    return repoGlobsOf(root).prettier.config
  }),
  fixable: {
    outputFiles: ({ root }) => {
      return repoGlobsOf(root).prettier.files
    },
    after: [install, emptyFiles, dashChars, indexTs, missingDependencies, readme, eslint],
  },
  granularity: 'file',
  isSafeToKill: true,
  timeoutMs: 10 * 60_000,
  takesToolArgs: true,
  run: async ({ root, log, stopSignal, isFix, isEverything, files, toolArgs }) => {
    // Given no path, Prettier formats nothing: `.` is every file
    const chosen = choosePathsForToolCommandLine(files, isEverything, ['.'])
    if (!chosen) {
      return
    }
    const mode = [...(isFix ? ['--write', '--list-different'] : ['--check']), ...toolArgs]
    log.log(`prettier ${mode.join(' ')}${chosen.said}`)

    const result = await runNpmBin(
      'prettier',
      [
        // Prettier's own cache, by content: a file it has seen as it is now is not read again
        '--cache',
        '--cache-strategy',
        'content',
        '--cache-location',
        `${RepoFolder.cache}/prettier/.prettier-cache`,
        // A file it has no parser for is no failure
        '--ignore-unknown',
        ...mode,
        ...chosen.paths,
      ],
      { cwd: root, cancelSignal: stopSignal, reject: false, onLine: log.line }
    )
    if (result.failed) {
      throw new Error(`prettier ${describeFailedRun(result)}`)
    }
  },
})
