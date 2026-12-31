import type { RunResult } from '@bemoje/run/RunResult'
import { getRepoRootDirpath } from '../../repo/workspaces/getRepoRootDirpath'
import { loadRepoGlobs } from '../../repo/config/loadRepoGlobs'
import repo from '../../../../../repo.config.ts'
import { runNpmBin } from '@bemoje/run/runNpmBin'

/**
 * Formats the files that the repo config gives prettier, with its cache, in the repo root, and lists the ones it
 * changed.
 */
export async function formatRepo(): Promise<RunResult> {
  const { prettier } = await loadRepoGlobs()
  return await runNpmBin(
    'prettier',
    [
      ...'--cache --cache-strategy content --cache-location'.split(' '),
      `${repo.root.caches.prettier}/.prettier-cache`,
      '--write',
      '--list-different',
      // A repo may have no file of one of the globs
      '--no-error-on-unmatched-pattern',
      ...prettier.files,
    ],
    { cwd: getRepoRootDirpath(), stderr: 'inherit', stdout: 'inherit' }
  )
}
