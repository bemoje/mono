import { getAppDataPath } from '@bemoje/os/getAppDataPath'
import upath from 'upath'

export const APPDATA_DIRPATH = getAppDataPath('bemoje', 'bfind')
export const CONFIG_FILEPATH = upath.join(APPDATA_DIRPATH, 'config.json')
export const INDEX_DATA_DIRPATH = upath.join(APPDATA_DIRPATH, 'index')
export const FILE_LIST_FILEPATH = upath.join(INDEX_DATA_DIRPATH, 'files.txt')
export const WORD_TRIE_DIRPATH = upath.join(INDEX_DATA_DIRPATH, 'split')
export const DIR_LIST_FILEPATH = upath.join(INDEX_DATA_DIRPATH, 'dirs.json')
export const INDEX_CONFIG_FILEPATH = upath.join(INDEX_DATA_DIRPATH, 'config.json')
