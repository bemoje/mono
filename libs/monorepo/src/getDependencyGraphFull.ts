import type { DependencyGraph } from './types/DependencyGraph'
import repo from '../../../repo.config.ts'
import { createDependencyGraph } from './createDependencyGraph'
import { getRepoRootDirpath } from './getRepoRootDirpath'
import { getWorkspaceSrcDirpaths } from './getWorkspaceSrcDirpaths'
import { getWorkspaces } from './getWorkspaces'
import { hasExtnamePrefix } from './hasExtnamePrefix'
import { listRepoFiles } from './listRepoFiles'

const CODE_FILE = /\.[cm]?[jt]sx?$/

/**
 * What every file of the repo imports, tests and config files included: `createDependencyGraph` from the src folder
 * of every workspace and each config file of code (`eslint.config.ts`) that git holds or does not ignore.
 *
 * @param root - Defaults to the repo root.
 */
export async function getDependencyGraphFull(root: string = getRepoRootDirpath()): Promise<DependencyGraph> {
  const workspaces = getWorkspaces(root)
  const configFiles = listRepoFiles(root).filter((file) => {
    return CODE_FILE.test(file) && hasExtnamePrefix(file, repo.extnamePrefixes.config)
  })
  return await createDependencyGraph({
    root,
    workspaces,
    entries: [...getWorkspaceSrcDirpaths(workspaces), ...configFiles],
    includeTests: true,
    includeConfigs: true,
  })
}
