import repo from '../../../../repo.config.ts'
import { defineTask } from '@bemoje/tasks/defineTask'
import { describeFailedRun } from '../lib/describeFailedRun'
import { eslint } from './eslint'
import { missingDependencies } from './missingDependencies'
import { prettier } from './prettier'
import { readme } from './readme'
import { removeToolCache } from '../lib/removeToolCache'
import { runNpmBin } from '@bemoje/run/runNpmBin'

/**
 * knip, started as the program itself (its `bin`): unused files, exports and dependencies, and unlisted ones, in the
 * whole repo, every time, with its own cache, of what it read of each file, which decides what there is to read. A
 * forced run deletes the cache first. It starts after every fixer that is in the run, so that none writes a file while
 * it reads. Every argument knip gets is here, but those given after `--` (`toolArgs`).
 */
export const knip = defineTask({
  name: 'knip',
  alias: 'k',
  summary: 'Find unused files, exports and dependencies with knip.',
  description: 'Always in the whole repo: its own cache skips what did not change.',
  dependsOn: [missingDependencies],
  after: [readme, eslint, prettier],
  isSafeToKill: true,
  timeoutMs: 10 * 60_000,
  takesToolArgs: true,
  run: async ({ root, log, stopSignal, isForced, toolArgs }) => {
    if (isForced) {
      await removeToolCache(root, repo.paths.caches.knip, log)
    }
    const args = [
      '--config',
      repo.paths.knipConfig,
      '--cache',
      '--cache-location',
      repo.paths.caches.knip,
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
