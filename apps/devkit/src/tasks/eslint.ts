import { RepoFolder } from '@bemoje/monorepo/RepoFolder'
import { defineTask } from '@bemoje/tasks/defineTask'
import { describeFailedRun } from '../lib/describeFailedRun'
import { missingDependencies } from './missingDependencies'
import { readme } from './readme'
import { removeToolCache } from '../lib/removeToolCache'
import { repoGlobsOf } from '../lib/repoGlobs'
import { runNpmBin } from '@bemoje/run/runNpmBin'
import { splitSelection } from '../lib/splitSelection'

const CACHE_DIRPATH = `${RepoFolder.cache}/eslint`

/**
 * ESLint, started as the program itself (its `bin`): lints the whole repo, errors only, every time, with its own cache,
 * by content, which decides what there is to lint (ESLint lints with types, so a file's result depends on what it
 * imports). With fix, it fixes what it can, and fails when an error is left. A forced run deletes the cache first. Globs
 * given to the run narrow it. Every argument ESLint gets is here, but those given after `--` (`toolArgs`).
 */
export const eslint = defineTask({
  name: 'eslint',
  alias: 'l',
  summary: 'Lint with ESLint, errors only.',
  description: [
    'Runs eslint --quiet on the whole repo, or on the globs given: its own cache skips what did not change.',
    'With --fix, fix what it can (eslint --fix).',
  ],
  fixable: {
    outputFiles: ({ root }) => {
      return repoGlobsOf(root).eslint.files
    },
    after: [missingDependencies, readme],
  },
  isSafeToKill: true,
  timeoutMs: 15 * 60_000,
  takesToolArgs: true,
  run: async ({ root, log, stopSignal, isFix, isForced, selection, toolArgs }) => {
    if (isForced) {
      await removeToolCache(root, CACHE_DIRPATH, log)
    }
    // Given no path, ESLint lints every file
    const { include, exclude } = splitSelection(selection)
    const args = [
      ...(isFix ? ['--fix'] : ['--quiet']),
      '--cache',
      '--cache-strategy',
      'content',
      '--cache-location',
      `${CACHE_DIRPATH}/.eslintcache`,
      '--no-error-on-unmatched-pattern',
      ...exclude.flatMap((glob) => {
        return ['--ignore-pattern', glob]
      }),
      ...toolArgs,
    ]
    log.log(`eslint ${[...args, ...include].join(' ')}`)

    const result = await runNpmBin('eslint', [...args, ...include], {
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
