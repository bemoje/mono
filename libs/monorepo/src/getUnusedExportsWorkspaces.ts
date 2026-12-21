import repo from '../../../repo.config.ts'
import type { Workspace } from './Workspace'
import { getRepoTags } from './getRepoTags'
import { getWorkspaces } from './getWorkspaces'
import { isTagged } from '@bemoje/tags/isTagged'
import upath from 'upath'

/** The workspaces that `getUnusedExports` reports on: every lib and every app but the playground (`playground` of repo.config.ts). */
export function getUnusedExportsWorkspaces(): Workspace[] {
  const { tags } = getRepoTags(repo)
  return getWorkspaces().filter((workspace) => {
    return (
      (workspace.kind === 'lib' || workspace.kind === 'app') &&
      !isTagged(tags, upath.join(workspace.path, repo.workspace.packageJson), 'playground')
    )
  })
}
