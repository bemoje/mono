import { SEEN_MARKS_FILE } from './SEEN_MARKS_FILE'
import type { SeenMarks } from './SeenMarks'
import fs from 'fs-extra'
import { getRepoRootDirpath } from '../../repo/workspaces/getRepoRootDirpath'
import { resolveRemovable } from '../../repo/files/resolveRemovable'
import { resolveWritable } from '../../repo/files/resolveWritable'
import { sortKeys } from '@bemoje/iter/sortKeys'

/** Writes the marks to their file, sorted by name, and removes the file when none are left. */
export function writeSeenMarks(marks: SeenMarks): void {
  const root = getRepoRootDirpath()
  if (!Object.keys(marks).length) {
    fs.removeSync(resolveRemovable(root, SEEN_MARKS_FILE))
    return
  }
  fs.outputFileSync(resolveWritable(root, SEEN_MARKS_FILE), `${JSON.stringify(sortKeys(marks), null, 2)}\n`)
}
