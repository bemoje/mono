import type { TagIndex } from '@bemoje/tags/TagIndex'
import { getRepoRootDirpath } from '../workspaces/getRepoRootDirpath'
import { indexTags } from '@bemoje/tags/indexTags'
import { listRepoFiles } from './listRepoFiles'
import { loadRepoGlobs } from '../config/loadRepoGlobs'

/** The files of the repo tagged (`listRepoFiles`), made once in a process for each repo root: what `dk report details` asks. */
const INDEXES_BY_ROOT = new Map<string, TagIndex>()

/**
 * The files of the repo as git sees them, each tagged with the tags of the repo (`getRepoTags`, `indexTags`), once for
 * its root: what `dk report details`, `tags` and `files` ask.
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
