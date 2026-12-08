import type { Config } from '../../config'
import { DIR_LIST_FILENAME } from '../../constants'
import { FILE_LIST_FILENAME } from '../../constants'
import { INDEX_CONFIG_FILENAME } from '../../constants'
import { INDEX_DATA_DIRPATH } from '../../constants'
import type { TrieMap } from '../../util/TrieMap'
import { WORD_TRIE_DIRNAME } from '../../constants'
import fs from 'fs-extra'
import { indexedConfig } from '../../config'
import { pruneIndexes } from '../../indexStore/pruneIndexes'
import upath from 'upath'

/**
 * Writes the index to a directory of its own, named by `startedAt`, and returns its path. It is the index that
 * searches use once its last file is there, so none reads one that is half written. Then deletes the indexes that
 * are no longer needed.
 */
export async function saveIndex(
  config: Config,
  startedAt: number,
  FILEPATHS: string[],
  DIRS: number[],
  TRIE: TrieMap<Set<number>>
): Promise<string> {
  const dirpath = upath.join(INDEX_DATA_DIRPATH, String(startedAt))
  await fs.emptyDir(upath.join(dirpath, WORD_TRIE_DIRNAME))
  for (const [key, value] of Object.entries(TRIE.root)) {
    await fs.writeFile(
      upath.join(dirpath, WORD_TRIE_DIRNAME, `${key}.json`),
      JSON.stringify(value, (_key, val: unknown) => {
        return val instanceof Set ? [...(val as Set<number>)] : val
      }),
      'utf8'
    )
  }
  await fs.writeFile(upath.join(dirpath, FILE_LIST_FILENAME), JSON.stringify(FILEPATHS), 'utf8')
  await fs.writeJson(upath.join(dirpath, DIR_LIST_FILENAME), DIRS)
  // Last, and whole at once: it is what says that the index is complete
  const configFilepath = upath.join(dirpath, INDEX_CONFIG_FILENAME)
  await fs.writeJson(`${configFilepath}.tmp`, indexedConfig(config))
  await fs.rename(`${configFilepath}.tmp`, configFilepath)
  await pruneIndexes()
  return dirpath
}
