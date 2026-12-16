import { RepoFolder } from '@bemoje/monorepo/RepoFolder'
import { defineTask } from '@bemoje/tasks/defineTask'
import { describeFailedRun } from '../lib/describeFailedRun'
import { eslint } from './eslint'
import { missingDependencies } from './missingDependencies'
import { readme } from './readme'
import { removeToolCache } from '../lib/removeToolCache'
import { repoGlobsOf } from '../lib/repoGlobs'
import { runNpmBin } from '@bemoje/run/runNpmBin'
import { splitSelection } from '../lib/splitSelection'
import { RepoRootFile } from '@bemoje/monorepo/RepoRootFile'

const CACHE_DIRPATH = `${RepoFolder.cache}/prettier`

/**
 * Prettier, started as the program itself (its `bin`: node runs its bin file, with no package manager, shell or script
 * of the root package.json between): checks that the whole repo is formatted, every time, with its own cache, by
 * content, which decides what there is to check. With fix it formats it, after the other fixers and ESLint, so that
 * none of them writes a file after it is formatted. A forced run deletes the cache first. Globs given to the run
 * narrow it. Every argument Prettier gets is here, but those given after `--` (`toolArgs`).
 */
export const prettier = defineTask({
  name: 'prettier',
  alias: 'prt',
  summary: 'Check that the files are formatted with Prettier.',
  description:
    'The whole repo, or the globs given: its own cache skips what did not change. With --fix, format them.',
  fixable: {
    outputFiles: ({ root }) => {
      return repoGlobsOf(root).prettier.files
    },
    after: [missingDependencies, readme, eslint],
  },
  isSafeToKill: true,
  timeoutMs: 10 * 60_000,
  takesToolArgs: true,
  run: async ({ root, log, stopSignal, isFix, isForced, selection, toolArgs }) => {
    if (isForced) {
      await removeToolCache(root, CACHE_DIRPATH, log)
    }
    // Given no path, Prettier formats nothing: `.` is every file
    const { include, exclude } = splitSelection(selection)
    const paths = [
      ...(include.length > 0 ? include : ['.']),
      ...exclude.map((glob) => {
        return `!${glob}`
      }),
    ]
    const mode = [...(isFix ? ['--write', '--list-different'] : ['--check']), ...toolArgs]
    log.log(`prettier ${[...mode, ...paths].join(' ')}`)

    const result = await runNpmBin(
      'prettier',
      [
        '--config',
        RepoRootFile.prettier,
        '--cache',
        '--cache-strategy',
        'content',
        '--cache-location',
        `${CACHE_DIRPATH}/.prettier-cache`,
        // A file it has no parser for is no failure
        '--ignore-unknown',
        '--no-error-on-unmatched-pattern',
        ...mode,
        ...paths,
      ],
      { cwd: root, cancelSignal: stopSignal, reject: false, onLine: log.line }
    )
    if (result.failed) {
      throw new Error(`prettier ${describeFailedRun(result)}`)
    }
  },
})
