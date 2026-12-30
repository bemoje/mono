import fs from 'fs-extra'
import { getColorEnv } from '@bemoje/node/getColorEnv'
import { getRepoRootDirpath } from '../../repo/workspaces/getRepoRootDirpath'
import { resolveWritable } from '../../repo/files/resolveWritable'
import { runNpmBin } from '@bemoje/run/runNpmBin'

/**
 * Writes the files of a new lib, then formats them with prettier, in place, as the format check of the gate checks them:
 * JSON.stringify does not lay out JSON the way prettier does (an array of one path on one line).
 *
 * @throws If prettier fails, with what it wrote.
 */
export async function writeFilesOfNewLib(
  /** Each by its path from the repo root, with its text. */
  files: readonly (readonly [string, string])[]
): Promise<void> {
  const root = getRepoRootDirpath()
  for (const [filepath, content] of files) {
    fs.outputFileSync(resolveWritable(root, filepath), content)
  }
  await formatWithPrettier(
    files.map(([filepath]) => {
      return filepath
    })
  )
}

// Run in the repo root, whose ignore files prettier reads from there
async function formatWithPrettier(filepaths: readonly string[]): Promise<void> {
  const { failed, all } = await runNpmBin(
    'prettier',
    ['--write', '--ignore-unknown', '--log-level', 'warn', ...filepaths],
    { cwd: getRepoRootDirpath(), env: getColorEnv(), reject: false, all: true }
  )
  if (failed) {
    throw new Error(`prettier could not format the files of the new lib:\n${all}`)
  }
}
