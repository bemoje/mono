import { SEEN_MARKS_FILE } from './SEEN_MARKS_FILE'
import type { SeenMarks } from './SeenMarks'
import fs from 'fs-extra'
import { getRepoRootDirpath } from '../../repo/workspaces/getRepoRootDirpath'
import upath from 'upath'
import { sortKeys } from '@bemoje/iter/sortKeys'

/**
 * Writes the marks to .changeset/seen.json, sorted by name, and removes the file when none are left.
 */
export function writeSeenMarks(marks: SeenMarks): void {
  const path = upath.join(getRepoRootDirpath(), SEEN_MARKS_FILE)
  if (!Object.keys(marks).length) {
    fs.removeSync(path)
    return
  }
  fs.outputFileSync(path, `${JSON.stringify(sortKeys(marks), null, 2)}\n`)
}
