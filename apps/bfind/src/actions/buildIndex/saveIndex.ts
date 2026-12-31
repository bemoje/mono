import type { Config } from '../../config'
import { FILE_LIST_FILENAME } from '../../constants'
import { INDEX_CONFIG_FILENAME } from '../../constants'
import { INDEX_DATA_DIRPATH } from '../../constants'
import fs from 'fs-extra'
import { indexedConfig } from '../../config'
import { pruneIndexes } from '../../indexStore/pruneIndexes'
import { toError } from '@bemoje/fn/toError'
import upath from 'upath'

/**
 * Writes the index to a directory of its own, named by `startedAt`, and returns its path. It is the index that
 * searches use once its last file is there, so none reads one that is half written. Then deletes the indexes that
 * are no longer needed. When the index cannot be written, its directory is deleted.
 */
export async function saveIndex(config: Config, startedAt: number, fspaths: readonly string[]): Promise<string> {
  const dirpath = upath.join(INDEX_DATA_DIRPATH, String(startedAt))
  try {
    await writeIndex(dirpath, config, fspaths)
  } catch (error) {
    // Here, as indexes are pruned only after a build that succeeds: while every
    // build fails, as on a full disk, they would pile up. Only this build's own
    // directory, so that one which builds at the same time keeps its own. One
    // that cannot be deleted now is deleted after a later build: why it could
    // not be written is what is thrown
    await fs.remove(dirpath).catch(() => {})
    throw toError(error)
  }
  await pruneIndexes()
  return dirpath
}

async function writeIndex(dirpath: string, config: Config, fspaths: readonly string[]): Promise<void> {
  await fs.emptyDir(dirpath)
  await fs.writeFile(upath.join(dirpath, FILE_LIST_FILENAME), JSON.stringify(fspaths), 'utf8')
  // Last, and whole at once: it is what says that the index is complete
  const configFilepath = upath.join(dirpath, INDEX_CONFIG_FILENAME)
  await fs.writeJson(`${configFilepath}.tmp`, indexedConfig(config))
  await fs.rename(`${configFilepath}.tmp`, configFilepath)
}
