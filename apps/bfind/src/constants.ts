import { getAppDataPath } from '@bemoje/os/getAppDataPath'
import path from 'node:path'

export const APPDATA_DIRPATH = getAppDataPath('bemoje', 'bfind')
export const CONFIG_FILEPATH = path.join(APPDATA_DIRPATH, 'config.json')
export const INDEX_DATA_DIRPATH = path.join(APPDATA_DIRPATH, 'index')
export const FILE_LIST_FILEPATH = path.join(INDEX_DATA_DIRPATH, 'files.txt')
export const WORD_TRIE_DIRPATH = path.join(INDEX_DATA_DIRPATH, 'split')
export const INDEX_CONFIG_FILEPATH = path.join(INDEX_DATA_DIRPATH, 'config.json')
