import type { DependencyGraph } from './DependencyGraph'
import { createDependencyGraph } from './createDependencyGraph'
import { getWorkspaceExamplesDirpaths } from '../workspaces/getWorkspaceExamplesDirpaths'
import { getWorkspaceSrcDirpaths } from '../workspaces/getWorkspaceSrcDirpaths'
import { getWorkspaceTestsDirpaths } from '../workspaces/getWorkspaceTestsDirpaths'
import { getWorkspaces } from '../workspaces/getWorkspaces'
import { listRepoFiles } from '../files/listRepoFiles'

const CODE_FILE = /\.([cm]?[jt]sx?|vue)$/

/**
 * What every file of the repo imports, tests and config files included: the graph from the source and tests folders of
 * every workspace, and from each file of code outside them that git holds or does not ignore: a config file, and the
 * site of the work app, its Vue files too.
 *
 * @param options.includeExamples - Also the example, benchmark and temp files, and the `examples` folder of every
 * workspace that has one.
 */
export async function getDependencyGraphFull(
  options: { includeExamples?: boolean } = {}
): Promise<DependencyGraph> {
  const sourceDirpaths = [
    ...getWorkspaceSrcDirpaths(getWorkspaces()),
    ...getWorkspaceTestsDirpaths(getWorkspaces()),
  ]
  const examplesDirpaths = getWorkspaceExamplesDirpaths(getWorkspaces())
  const codeElsewhere = listRepoFiles().filter((file) => {
    return (
      CODE_FILE.test(file) &&
      ![...sourceDirpaths, ...examplesDirpaths].some((dirpath) => {
        return file.startsWith(`${dirpath}/`)
      })
    )
  })
  return await createDependencyGraph({
    entries: [...sourceDirpaths, ...(options.includeExamples ? examplesDirpaths : []), ...codeElsewhere],
    includeExamples: options.includeExamples,
    includeTests: true,
    includeConfigs: true,
  })
}
