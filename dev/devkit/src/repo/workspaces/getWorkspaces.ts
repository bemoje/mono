import { Workspace } from './Workspace'
import { getRepoRootDirpath } from './getRepoRootDirpath'
import { getWorkspaceDirpaths } from './getWorkspaceDirpaths'
import { memoize } from 'es-toolkit/function/memoize'

/**
 * Reads every workspace matched by the 'workspaces' patterns of the root package.json, sorted
 * by path. The repo root is not one of them (a pattern that names it is left out), and neither is a directory whose
 * package.json has no name: the problems of the workspaces name both.
 *
 * Read once for each repo root, and shared: nobody changes the list or its workspaces.
 */
export const getWorkspaces = memoize(
  (): readonly Workspace[] => {
    return getWorkspaceDirpaths().flatMap((dirpath) => {
      return Workspace.read(dirpath) ?? []
    })
  },
  {
    getCacheKey: () => {
      return getRepoRootDirpath()
    },
  }
)
