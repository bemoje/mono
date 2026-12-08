import type { Config } from '../../config'
import { DIR_LIST_FILEPATH } from '../../constants'
import { FILE_LIST_FILEPATH } from '../../constants'
import { INDEX_CONFIG_FILEPATH } from '../../constants'
import type { TrieMap } from '../../util/TrieMap'
import { WORD_TRIE_DIRPATH } from '../../constants'
import fs from 'fs-extra'
import { indexedConfig } from '../../config'
import upath from 'upath'

export async function saveIndex(
  config: Config,
  FILEPATHS: string[],
  DIRS: number[],
  TRIE: TrieMap<Set<number>>
): Promise<void> {
  await fs.emptyDir(WORD_TRIE_DIRPATH)
  for (const [key, value] of Object.entries(TRIE.root)) {
    await fs.writeFile(
      upath.join(WORD_TRIE_DIRPATH, `${key}.json`),
      JSON.stringify(value, (_key, val: unknown) => {
        return val instanceof Set ? [...(val as Set<number>)] : val
      }),
      'utf8'
    )
  }
  await fs.writeFile(FILE_LIST_FILEPATH, JSON.stringify(FILEPATHS), 'utf8')
  await fs.writeJson(DIR_LIST_FILEPATH, DIRS)
  await fs.writeJson(INDEX_CONFIG_FILEPATH, indexedConfig(config))
}
