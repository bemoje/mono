import type { DependencyGraph } from './DependencyGraph'
import { createDependencyGraph } from './createDependencyGraph'
import { getWorkspaceExamplesDirpaths } from '../workspaces/getWorkspaceExamplesDirpaths'
import { getWorkspaceSrcDirpaths } from '../workspaces/getWorkspaceSrcDirpaths'
import { getWorkspaces } from '../workspaces/getWorkspaces'
import { listRepoFiles } from '../files/listRepoFiles'

const CODE_FILE = /\.([cm]?[jt]sx?|vue)$/

/**
 * What every file of the repo imports, tests and config files included: `createDependencyGraph` from the src folder
 * of every workspace, and from each file of code outside them that git holds or does not ignore: a config file, and the
 * site of the work app, its `.vue` files too.
 *
 * @param options.includeExamples - Also the example, benchmark and temp files, and the `examples` folder of every
 * workspace that has one.
 */
export async function getDependencyGraphFull(
  options: { includeExamples?: boolean } = {}
): Promise<DependencyGraph> {
  const srcDirpaths = getWorkspaceSrcDirpaths(getWorkspaces())
  const examplesDirpaths = getWorkspaceExamplesDirpaths(getWorkspaces())
  const codeElsewhere = listRepoFiles().filter((file) => {
    return (
      CODE_FILE.test(file) &&
      ![...srcDirpaths, ...examplesDirpaths].some((dirpath) => {
        return file.startsWith(`${dirpath}/`)
      })
    )
  })
  return await createDependencyGraph({
    entries: [...srcDirpaths, ...(options.includeExamples ? examplesDirpaths : []), ...codeElsewhere],
    includeExamples: options.includeExamples,
    includeTests: true,
    includeConfigs: true,
  })
}
