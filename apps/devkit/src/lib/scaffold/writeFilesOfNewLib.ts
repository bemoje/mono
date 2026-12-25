import fs from 'fs-extra'
import { getRepoRootDirpath } from '../../repo/workspaces/getRepoRootDirpath'
import { runNpmBin } from '@bemoje/run/runNpmBin'
import upath from 'upath'

/**
 * Writes the files of a new lib (`renderFilesOfNewLib`), then formats them with prettier, in place, as prettier-check
 * checks them: JSON.stringify does not lay out JSON the way prettier does (an array of one path on one line).
 *
 * @param files - Each by its path from the repo root, with its text.
 * @throws {Error} If prettier fails, with what it wrote.
 */
export async function writeFilesOfNewLib(files: readonly (readonly [string, string])[]): Promise<void> {
  const root = getRepoRootDirpath()
  for (const [filepath, content] of files) {
    fs.outputFileSync(upath.join(root, filepath), content)
  }
  await formatWithPrettier(
    files.map(([filepath]) => {
      return filepath
    })
  )
}

/** Run in the repo root, whose ignore files prettier reads from there. */
async function formatWithPrettier(filepaths: readonly string[]): Promise<void> {
  const { failed, all } = await runNpmBin(
    'prettier',
    ['--write', '--ignore-unknown', '--log-level', 'warn', ...filepaths],
    { cwd: getRepoRootDirpath(), reject: false, all: true }
  )
  if (failed) {
    throw new Error(`prettier could not format the files of the new lib:\n${all}`)
  }
}
