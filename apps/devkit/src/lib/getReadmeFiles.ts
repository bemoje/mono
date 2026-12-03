import { BuiltPackageFile } from '@bemoje/monorepo/BuiltPackageFile'
import { RepoRootFile } from '@bemoje/monorepo/RepoRootFile'
import fs from 'node:fs'
import { getWorkspaces } from '@bemoje/monorepo/getWorkspaces'
import upath from 'upath'

/**
 * The READMEs of the repo, as paths from the root: the root's, which build-readme writes from its template, and that
 * of every workspace that has one (`getWorkspaces`), which build-readme writes the exports of a lib into and formats.
 *
 * @param root - The repo root.
 */
export function getReadmeFiles(root: string): string[] {
  return [
    RepoRootFile.readme,
    ...getWorkspaces(root)
      .map((workspace) => upath.join(workspace.relativePath, BuiltPackageFile.readme))
      .filter((file) => fs.existsSync(upath.join(root, file))),
  ]
}
