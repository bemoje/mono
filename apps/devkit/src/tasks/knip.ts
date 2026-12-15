import { RepoFolder } from '@bemoje/monorepo/RepoFolder'
import { defineTask } from '@bemoje/tasks/defineTask'
import { describeFailedRun } from '../lib/describeFailedRun'
import { repoGlobsOf } from '../lib/repoGlobs'
import { runNpmBin } from '@bemoje/run/runNpmBin'
import { withTaskCode } from '../lib/withTaskCode'
import { indexTs } from './indexTs'
import { missingDependencies } from './missingDependencies'

/**
 * knip, started as the program itself (its `bin`): unused files, exports and dependencies, and unlisted ones, in the
 * whole repo. Every argument knip gets is here, but those given after `--` (`toolArgs`).
 */
export const knip = defineTask({
  name: 'knip',
  alias: 'k',
  summary: 'Find unused files, exports and dependencies with knip.',
  description: 'Always in the whole repo.',
  inputFiles: ({ root }) => {
    return repoGlobsOf(root).knip.files
  },
  // Beside its own config, knip reads the configs of the tools it has plugins for
  configFiles: withTaskCode(import.meta.url, (root) => {
    return repoGlobsOf(root).knip.config
  }),
  dependsOn: [indexTs, missingDependencies],
  isSafeToKill: true,
  timeoutMs: 10 * 60_000,
  takesToolArgs: true,
  run: async ({ root, log, stopSignal, toolArgs }) => {
    const args = [
      '--config',
      'knip.config.ts',
      // knip's own cache, of what it read of each file
      '--cache',
      '--cache-location',
      `${RepoFolder.cache}/knip`,
      ...toolArgs,
    ]
    log.log(`knip ${args.join(' ')}`)

    const result = await runNpmBin('knip', args, {
      cwd: root,
      cancelSignal: stopSignal,
      reject: false,
      onLine: log.line,
    })
    if (result.failed) {
      throw new Error(`knip ${describeFailedRun(result)}`)
    }
  },
})
