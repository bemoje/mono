import fs from 'fs-extra'
import repo from '../../../../repo.config.ts'
import { resolveRemovable } from '../repo/files/resolveRemovable'

/**
 * Deletes the cache directory of the repo, which the next gate builds again.
 */
export async function clearCachesAction(): Promise<void> {
  await fs.remove(resolveRemovable(process.cwd(), repo.root.cache))
}
