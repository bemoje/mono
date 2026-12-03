import { RepoFolder } from '@bemoje/monorepo/RepoFolder'
import { defineTask } from '@bemoje/tasks/defineTask'
import { eslint } from './eslint'
import { fixDashChars } from './fixDashChars'
import { fixEmptyFiles } from './fixEmptyFiles'
import { fixIndexTs } from './fixIndexTs'
import { fixMissingDependencies } from './fixMissingDependencies'
import { fixWorkspaceImports } from './fixWorkspaceImports'
import { install } from './install'
import { repoGlobsOf } from '../lib/repoGlobs'
import { runBin } from '@bemoje/monorepo/runBin'
import { withTaskCode } from '../lib/withTaskCode'

/**
 * Prettier, started as the program itself (`runBin`: node runs its bin file, with no package manager, shell or script
 * of the root package.json between): checks that the changed files are formatted, each on its own. With fix it formats
 * them, the last of the fixers, so what the others wrote is formatted. Every argument Prettier gets is here.
 */
export const prettier = defineTask({
  name: 'prettier',
  description: 'Check that the changed files are formatted with Prettier; with --fix, format them.',
  inputFiles: ({ root }) => repoGlobsOf(root).prettier.files,
  configFiles: withTaskCode(import.meta.url, (root) => repoGlobsOf(root).prettier.config),
  fixable: {
    outputFiles: ({ root }) => repoGlobsOf(root).prettier.files,
    after: [install, fixEmptyFiles, fixDashChars, fixIndexTs, fixWorkspaceImports, fixMissingDependencies, eslint],
  },
  granularity: 'file',
  isSafeToKill: true,
  timeoutMs: 10 * 60_000,
  run: async ({ root, log, stopSignal, isFix, isEverything, files }) => {
    // The command line of a process holds 32,767 characters on Windows: a list longer than that is every file
    const paths = isEverything || files.join(' ').length > 30_000 ? ['.'] : files
    if (paths.length === 0) {
      return
    }
    const mode = isFix ? ['--write', '--list-different'] : ['--check']
    log.log(`prettier ${mode.join(' ')} ${paths === files ? `<${files.length} files>` : '.'}`)

    const { exitCode, canceled } = await runBin(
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
        ...paths,
      ],
      { cwd: root, signal: stopSignal, onLine: log.line }
    )
    if (canceled) {
      throw new Error('prettier was stopped')
    }
    if (exitCode !== 0) {
      throw new Error(`prettier failed with exit code ${exitCode}`)
    }
  },
})
