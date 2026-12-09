import { getAppDataPath } from '@bemoje/os/getAppDataPath'
import upath from 'upath'

export const APPDATA_DIRPATH = getAppDataPath('bemoje', 'bfind')
export const CONFIG_FILEPATH = upath.join(APPDATA_DIRPATH, 'config.json')
/** Copies of the config, each named by when it was taken. */
export const CONFIG_HISTORY_DIRPATH = upath.join(APPDATA_DIRPATH, 'config-history')
/** Holds a directory for each build of the index, named by the time the build started. */
export const INDEX_DATA_DIRPATH = upath.join(APPDATA_DIRPATH, 'index')
/** Exists while the index is being built, and holds the id of the process that builds it. */
export const INDEX_LOCK_FILEPATH = upath.join(APPDATA_DIRPATH, 'index.lock')
/** What the last build in the background printed. */
export const INDEX_LOG_FILEPATH = upath.join(APPDATA_DIRPATH, 'index.log')
/** The paths of the files indexed, as JSON. */
export const FILE_LIST_FILENAME = 'files.txt'
/**
 * Written last: an index that has it is complete. Its name tells the format of the index, the 2 in it: an index of
 * another format is not found, and is deleted as a build that was abandoned.
 */
export const INDEX_CONFIG_FILENAME = 'config.2.json'
/** A build that has taken longer is taken for one that ended without saying so. */
export const INDEX_BUILD_ABANDONED_AFTER_MS = 60 * 60 * 1000
