import { getRepoRootDirpath } from './getRepoRootDirpath'
import { runNpmBin } from '@bemoje/run/runNpmBin'

/** Runs knip with its cache, in the repo root. */
export async function knip() {
  return await runNpmBin(
    'knip',
    [...'--config knip.config.ts'.split(' '), ...'--cache --cache-location .cache/knip'.split(' ')],
    { cwd: getRepoRootDirpath(), stderr: 'inherit', stdout: 'inherit' }
  )
}
