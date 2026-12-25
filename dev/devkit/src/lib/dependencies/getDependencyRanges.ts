import repo from '../../../../../repo.config.ts'
import type { DependencyRange } from './DependencyRange'
import type { PackageJson } from '@bemoje/types/PackageJson'
import fs from 'fs-extra'
import { getRepoRootDirpath } from '../../repo/workspaces/getRepoRootDirpath'
import { getWorkspaceDirpaths } from '../../repo/workspaces/getWorkspaceDirpaths'
import upath from 'upath'

const FIELDS = ['dependencies', 'devDependencies', 'optionalDependencies'] as const

/**
 * The ranges by which the root and every workspace depend on a package: `dependencies`, `devDependencies` and
 * `optionalDependencies`, read from the package.json files as they are now (not the copy `getWorkspaces` shares).
 */
export function getDependencyRanges(): DependencyRange[] {
  const root = getRepoRootDirpath()
  return ['.', ...getWorkspaceDirpaths()].flatMap((dirpath) => {
    const packageJson = fs.readJsonSync(upath.join(root, dirpath, repo.workspace.packageJson)) as PackageJson
    return FIELDS.flatMap((field) => {
      return Object.entries<string>((packageJson[field] as Record<string, string> | undefined) ?? {}).map(
        ([name, range]) => {
          return { workspace: packageJson.name ?? dirpath, field, name, range }
        }
      )
    })
  })
}
