import { FILE_LIST_FILENAME } from '../../constants'
import { WORD_TRIE_DIRNAME } from '../../constants'
import { bytesToMegabytes } from '@bemoje/number/bytesToMegabytes'
import fs from 'fs-extra'
import { round } from 'es-toolkit'
import { sum } from 'es-toolkit'
import upath from 'upath'

/** The megabytes of the index in `dirpath`. */
export async function getIndexSize(dirpath: string): Promise<number> {
  const trieDirpath = upath.join(dirpath, WORD_TRIE_DIRNAME)
  const trieFnames = await fs.readdir(trieDirpath)
  const trieFsizes = await Promise.all(
    trieFnames.map(async (fname) => {
      return (await fs.stat(upath.join(trieDirpath, fname))).size
    })
  )
  const pathsSize = (await fs.stat(upath.join(dirpath, FILE_LIST_FILENAME))).size
  return round(bytesToMegabytes(pathsSize + sum(trieFsizes)))
}
