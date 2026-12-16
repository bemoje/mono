import type { TaskLog } from '@bemoje/tasks/TaskLog'
import fs from 'fs-extra'
import upath from 'upath'

/**
 * Deletes the cache of a tool, a folder or a file: what a forced run starts from. One that is not there is no error.
 *
 * @param cachepath - From the root.
 * @throws {Error} When the path is the root or outside it: only what is inside the root is deleted.
 */
export async function removeToolCache(root: string, cachepath: string, log: TaskLog): Promise<void> {
  const absolute = upath.resolve(root, cachepath)
  const relative = upath.relative(root, absolute)
  const isOutside = relative === '..' || relative.startsWith('../') || upath.isAbsolute(relative)
  if (relative === '' || isOutside) {
    throw new Error(`The cache ${cachepath} is not inside ${root}: it is not deleted.`)
  }
  log.log(`Forced: deleting the cache ${relative}`)
  await fs.remove(absolute)
}
