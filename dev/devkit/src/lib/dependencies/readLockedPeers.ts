import { getPackageManager } from '../../repo/packages/getPackageManager'
import { getRepoRootDirpath } from '../../repo/workspaces/getRepoRootDirpath'
import fs from 'fs-extra'
import type { LockedPeer } from '../../repo/packages/LockedPeer'
import upath from 'upath'

/**
 * The peer dependencies that the installed packages declare, read from the lock file of the repo by its package manager
 * (`PackageManager.lockedPeers`).
 *
 * @returns Nothing when the package manager cannot read its lock file, or the repo has none.
 */
export async function readLockedPeers(): Promise<readonly LockedPeer[] | undefined> {
  const packageManager = getPackageManager()
  const file = upath.join(getRepoRootDirpath(), packageManager.lockfile)
  return (await fs.pathExists(file)) ? packageManager.lockedPeers(await fs.readFile(file, 'utf8')) : undefined
}
