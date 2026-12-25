import { SEEN_MARKS_FILE } from './SEEN_MARKS_FILE'
import type { SeenMarks } from './SeenMarks'
import fs from 'fs-extra'
import { getRepoRootDirpath } from '../../repo/workspaces/getRepoRootDirpath'
import upath from 'upath'

/**
 * The marks of `changeset seen` in .changeset/seen.json: none when the file is not there.
 */
export function readSeenMarks(): SeenMarks {
  const path = upath.join(getRepoRootDirpath(), SEEN_MARKS_FILE)
  return fs.existsSync(path) ? (fs.readJsonSync(path) as SeenMarks) : {}
}
