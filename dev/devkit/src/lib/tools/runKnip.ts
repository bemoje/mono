import type { RunResult } from '@bemoje/run/RunResult'
import { getRepoRootDirpath } from '../../repo/workspaces/getRepoRootDirpath'
import repo from '../../../../../repo.config.ts'
import { runNpmBin } from '@bemoje/run/runNpmBin'

/** Runs knip with its cache, in the repo root. */
export async function runKnip(): Promise<RunResult> {
  return await runNpmBin(
    'knip',
    ['--config', repo.root.knipConfig, '--cache', '--cache-location', repo.root.caches.knip],
    { cwd: getRepoRootDirpath(), stderr: 'inherit', stdout: 'inherit' }
  )
}
