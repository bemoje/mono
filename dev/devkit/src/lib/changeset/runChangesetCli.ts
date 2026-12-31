import repo from '../../../../../repo.config.ts'
import type { RunNpmBinOptions } from '@bemoje/run/RunNpmBinOptions'
import { checkWorkspaceFiles } from '../../repo/workspaces/checkWorkspaceFiles'
import { getRepoRootDirpath } from '../../repo/workspaces/getRepoRootDirpath'
import { resolveWritable } from '../../repo/files/resolveWritable'
import { runNpmBin } from '@bemoje/run/runNpmBin'

/**
 * Starts the changesets CLI: the bin of `@changesets/cli`, not the script of that name in the root manifest.
 *
 * @throws If what it writes, the changesets or a manifest or changelog, is a link that leads out of the repo, or behind
 * one.
 */
export function runChangesetCli<OptionsType extends RunNpmBinOptions>(
  args: readonly string[],
  options: OptionsType
): ReturnType<typeof runNpmBin<OptionsType & { of: string }>> {
  resolveWritable(getRepoRootDirpath(), repo.root.changesets)
  checkWorkspaceFiles([repo.workspace.packageJson, repo.workspace.changelog])
  return runNpmBin('changeset', args, { ...options, of: '@changesets/cli' })
}
