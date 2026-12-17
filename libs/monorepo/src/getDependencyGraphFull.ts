import type { DependencyGraph } from './types/DependencyGraph'
import repo from '../../../repo.config.ts'
import { createDependencyGraph } from './createDependencyGraph'
import { getWorkspaceSrcDirpaths } from './getWorkspaceSrcDirpaths'
import { getWorkspaces } from './getWorkspaces'
import { hasExtnamePrefix } from './hasExtnamePrefix'
import { listRepoFiles } from './listRepoFiles'

const CODE_FILE = /\.[cm]?[jt]sx?$/

/**
 * What every file of the repo imports, tests and config files included: `createDependencyGraph` from the src folder
 * of every workspace and each config file of code (`eslint.config.ts`) that git holds or does not ignore.
 */
export async function getDependencyGraphFull(): Promise<DependencyGraph> {
  const configFiles = listRepoFiles().filter((file) => {
    return CODE_FILE.test(file) && hasExtnamePrefix(file, repo.extnamePrefixes.config)
  })
  return await createDependencyGraph({
    entries: [...getWorkspaceSrcDirpaths(getWorkspaces()), ...configFiles],
    includeTests: true,
    includeConfigs: true,
  })
}
