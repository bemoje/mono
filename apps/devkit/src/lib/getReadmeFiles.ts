import { BuiltPackageFile } from '@bemoje/monorepo/BuiltPackageFile'
import { RepoRootFile } from '@bemoje/monorepo/RepoRootFile'
import fs from 'node:fs'
import { getWorkspaces } from '@bemoje/monorepo/getWorkspaces'
import upath from 'upath'

/**
 * The READMEs of the repo, as paths from the root: the root's, and
 * that of every workspace that has one (`getWorkspaces`): the task readme writes the generated parts of them (in a
 * lib's, its exports) and formats them.
 *
 * @param root - The repo root.
 */
export function getReadmeFiles(root: string): string[] {
  return [
    RepoRootFile.readme,
    ...getWorkspaces(root)
      .map((workspace) => {
        return upath.join(workspace.path, BuiltPackageFile.readme)
      })
      .filter((file) => {
        return fs.existsSync(upath.join(root, file))
      }),
  ]
}
