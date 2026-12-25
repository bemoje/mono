import { SEEN_MARKS_FILE } from './SEEN_MARKS_FILE'
import type { SeenMarks } from './SeenMarks'
import fs from 'fs-extra'
import { getRepoRootDirpath } from '../../repo/workspaces/getRepoRootDirpath'
import upath from 'upath'

/**
 * Writes the marks to .changeset/seen.json, sorted by name, and removes the file when none are left.
 */
export function writeSeenMarks(marks: SeenMarks): void {
  const path = upath.join(getRepoRootDirpath(), SEEN_MARKS_FILE)
  const names = Object.keys(marks).sort()
  if (!names.length) {
    fs.removeSync(path)
    return
  }
  const sorted = Object.fromEntries(
    names.map((name) => {
      return [name, marks[name]]
    })
  )
  fs.outputFileSync(path, `${JSON.stringify(sorted, null, 2)}\n`)
}
