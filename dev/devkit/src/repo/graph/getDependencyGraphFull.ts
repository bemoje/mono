import type { DependencyGraph } from './DependencyGraph'
import repo from '../../../../../repo.config.ts'
import { createDependencyGraph } from './createDependencyGraph'
import { getWorkspaceExamplesDirpaths } from '../workspaces/getWorkspaceExamplesDirpaths'
import { getWorkspaceSrcDirpaths } from '../workspaces/getWorkspaceSrcDirpaths'
import { getWorkspaces } from '../workspaces/getWorkspaces'
import { hasExtnamePrefix } from '../files/hasExtnamePrefix'
import { listRepoFiles } from '../files/listRepoFiles'

const CODE_FILE = /\.[cm]?[jt]sx?$/

/**
 * What every file of the repo imports, tests and config files included: `createDependencyGraph` from the src folder
 * of every workspace and each config file of code (`eslint.config.ts`) that git holds or does not ignore.
 *
 * @param options.includeExamples - Also the example, benchmark and temp files, and the `examples` folder of every
 * workspace that has one.
 * @param options.entries - More folders and files to start from, as paths from the repo root.
 */
export async function getDependencyGraphFull(
  options: { includeExamples?: boolean; entries?: readonly string[] } = {}
): Promise<DependencyGraph> {
  const configFiles = listRepoFiles().filter((file) => {
    return CODE_FILE.test(file) && hasExtnamePrefix(file, repo.extnamePrefixes.config)
  })
  return await createDependencyGraph({
    entries: [
      ...getWorkspaceSrcDirpaths(getWorkspaces()),
      ...(options.includeExamples ? getWorkspaceExamplesDirpaths(getWorkspaces()) : []),
      ...configFiles,
      ...(options.entries ?? []),
    ],
    includeExamples: options.includeExamples,
    includeTests: true,
    includeConfigs: true,
  })
}
