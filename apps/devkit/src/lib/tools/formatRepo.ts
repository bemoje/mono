import { getRepoRootDirpath } from '../../repo/workspaces/getRepoRootDirpath'
import { runNpmBin } from '@bemoje/run/runNpmBin'

/** Formats the files of the repo with prettier and its cache, in the repo root, and lists the ones it changed. */
export async function formatRepo() {
  return await runNpmBin(
    'prettier',
    [
      ...'--cache --cache-strategy content --cache-location .cache/prettier/.prettier-cache'.split(' '),
      '--ignore-unknown',
      '--write',
      '--list-different',
      '.',
    ],
    { cwd: getRepoRootDirpath(), stderr: 'inherit', stdout: 'inherit' }
  )
}
