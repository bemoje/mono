import repo from '../../../../../repo.config.ts'
import type { ConfigProblem } from '../../repo/config/ConfigProblem'
import type { NodeTie } from './NodeTie'
import { describeLibPlatforms } from './describeLibPlatforms'
import { getConfigProblems } from '../../repo/config/getConfigProblems'
import { getLibNodeTies } from './getLibNodeTies'
import { getPublicDevWorkspaces } from '../../repo/workspaces/getPublicDevWorkspaces'
import { getRepoFileProblems } from '../../repo/config/getRepoFileProblems'
import { getWorkspaces } from '../../repo/workspaces/getWorkspaces'
import { loadRepoGlobs } from '../../repo/config/loadRepoGlobs'

/**
 * What the platform check finds: the problems of the config that devkit reads, those of the files of the repo by their
 * tags, each dev workspace that is not private, and the platforms of the libs against what ties each to node.
 */
export async function checkPlatforms(): Promise<
  ReturnType<typeof describeLibPlatforms> & {
    invalid: ConfigProblem[]
    ofFiles: ConfigProblem[]
    publicDev: ConfigProblem[]
    /** What ties each lib to node, by the lib's name. */
    tiesOf: ReadonlyMap<string, readonly NodeTie[]>
  }
> {
  const workspaces = getWorkspaces()
  const tiesOf = await getLibNodeTies()
  const invalid = await getConfigProblems()
  const ofFiles = getRepoFileProblems(repo, (await loadRepoGlobs()).tags)
  const publicDev = getPublicDevWorkspaces().map((workspace) => {
    const file = workspace.packageJsonPath
    return {
      file,
      key: 'private',
      message: `${file}: a workspace of ${repo.kinds.dev}/ is never published, so its ${repo.workspace.packageJson} says "private": true.`,
    }
  })
  return { invalid, ofFiles, publicDev, tiesOf, ...describeLibPlatforms(workspaces, tiesOf) }
}
