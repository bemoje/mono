import type { TagIndex } from '@bemoje/tags/TagIndex'
import { getRepoRootDirpath } from '../workspaces/getRepoRootDirpath'
import { indexTags } from '@bemoje/tags/indexTags'
import { listRepoFiles } from './listRepoFiles'
import { loadRepoGlobs } from '../config/loadRepoGlobs'

// Made once in a process for each repo root
const INDEXES_BY_ROOT = new Map<string, TagIndex>()

/**
 * The files of the repo as git sees them, each tagged with the tags of the repo, once for its root: what the reports
 * on the details, tags and files of the repo ask.
 */
export async function loadRepoIndex(): Promise<TagIndex> {
  const root = getRepoRootDirpath()
  const done = INDEXES_BY_ROOT.get(root)
  if (done) {
    return done
  }
  const index = indexTags((await loadRepoGlobs()).tags.tags, listRepoFiles())
  INDEXES_BY_ROOT.set(root, index)
  return index
}
