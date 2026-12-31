import repo from '../../../../../repo.config.ts'
import { BUILD_RECORD_FILE } from '../../repo/workspaces/BUILD_RECORD_FILE'
import { PLAYGROUND_SRC } from '../../repo/workspaces/PLAYGROUND_SRC'
import { createHash } from 'node:crypto'
import fs from 'fs-extra'
import { globSync } from 'glob'
import upath from 'upath'

// The records of the finished builds, one directory a kind and a workspace, and
// the source of the playground
const IGNORED_INPUTS = [`${repo.root.dist}/*/*/${BUILD_RECORD_FILE}`, `${PLAYGROUND_SRC}/**/*`] as const

/**
 * A hash of the path, time and size of what reports read and git ignores, so that a change to it shows though the tree
 * stays as it is.
 */
export function fingerprintIgnoredInputs(
  /** The root of the checkout. */
  root: string
): string {
  const files = globSync([...IGNORED_INPUTS], {
    cwd: root,
    nodir: true,
    posix: true,
    ignore: `**/${repo.root.nodeModules}/**`,
  })
  const hash = createHash('sha256')
  for (const file of files.toSorted()) {
    // Gone since it was listed: its path alone is another hash
    const stats = fs.statSync(upath.join(root, file), { throwIfNoEntry: false })
    hash.update(`${JSON.stringify([file, stats?.mtimeMs, stats?.size])}\n`)
  }
  return hash.digest('hex')
}
