import { FILE_LIST_FILEPATH } from '../../constants'
import { WORD_TRIE_DIRPATH } from '../../constants'
import { bytesToMegabytes } from '@bemoje/number/bytesToMegabytes'
import fs from 'fs-extra'
import path from 'node:path'
import { round } from 'es-toolkit'
import { sum } from 'es-toolkit'

export async function getIndexSize(): Promise<number> {
  const trieFnames = await fs.readdir(WORD_TRIE_DIRPATH)
  const trieFsizes = await Promise.all(
    trieFnames.map(async (fname) => {
      return (await fs.stat(path.join(WORD_TRIE_DIRPATH, fname))).size
    })
  )
  const pathsSize = (await fs.stat(FILE_LIST_FILEPATH)).size
  return round(bytesToMegabytes(pathsSize + sum(trieFsizes)))
}
