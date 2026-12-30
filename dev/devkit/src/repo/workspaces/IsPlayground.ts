import repo from '../../../../../repo.config.ts'
import { getRepoTags } from '../config/getRepoTags'
import { isTagged } from '@bemoje/tags/isTagged'
import upath from 'upath'

/**
 * Whether a workspace is the playground, tried out by hand: the repo config tags its package.json as that. The tags
 * are read once, for every workspace asked.
 */
export function IsPlayground(): (workspace: { readonly path: string }) => boolean {
  const { tags } = getRepoTags(repo)
  return ({ path }) => {
    return isTagged(tags, upath.join(path, repo.workspace.packageJson), 'playground')
  }
}
