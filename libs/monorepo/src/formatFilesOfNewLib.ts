import { getRepoRootDirpath } from './getRepoRootDirpath'
import { runNpmBin } from '@bemoje/run/runNpmBin'

/**
 * Formats the files written for a new lib with prettier, in place, as prettier-check checks them: run in the repo root, whose ignore
 * files prettier reads from there.
 *
 * @param filepaths - Paths from the repo root.
 * @throws {Error} If prettier fails, with what it wrote.
 */
export async function formatFilesOfNewLib(filepaths: readonly string[]): Promise<void> {
  const { failed, all } = await runNpmBin(
    'prettier',
    ['--write', '--ignore-unknown', '--log-level', 'warn', ...filepaths],
    { cwd: getRepoRootDirpath(), reject: false, all: true }
  )
  if (failed) {
    throw new Error(`prettier could not format the files of the new lib:\n${all}`)
  }
}
