import { getAppDataPath } from '@bemoje/os/getAppDataPath'
import upath from 'upath'

/** The directory where the app stores its data. */
export const APPDATA_DIRPATH = getAppDataPath('bemoje', 'bfind')

/** What to do about a backslash of a preset that is written once in the config file. */
export const JSON_BACKSLASH_HINT =
  'A backslash in a JSON string is written twice (\\\\). Or save the preset with: bfind presets set <name> <words...>'

/** The path to the main config file. */
export const CONFIG_FILEPATH = upath.join(APPDATA_DIRPATH, 'config.json')

/** Copies of the config, each named by when it was taken. */
export const CONFIG_HISTORY_DIRPATH = upath.join(APPDATA_DIRPATH, 'config-history')

/** The maximum number of config history files to keep. */
export const CONFIG_HISTORY_MAX = 50

/** Holds a directory for each build of the index, named by the time the build started. */
export const INDEX_DATA_DIRPATH = upath.join(APPDATA_DIRPATH, 'index')

/** The name of the directory of a build: the time it started, in milliseconds. */
export const INDEX_DIRNAME = /^\d+$/

/** How many of the complete indexes are kept: a search that is open may still read the one before the newest. */
export const INDEXES_KEPT = 2

/** Exists while the index is being built, and holds the id of the process that builds it. */
export const INDEX_LOCK_FILEPATH = upath.join(APPDATA_DIRPATH, 'index.lock')

/** What the last build in the background printed. */
export const INDEX_LOG_FILEPATH = upath.join(APPDATA_DIRPATH, 'index.log')

/** The paths of the files indexed, as JSON. */
export const FILE_LIST_FILENAME = 'files.txt'

/** Written last: an index that has it is complete. */
export const INDEX_CONFIG_FILENAME = 'config.json'

/** A build that has taken longer is taken for one that ended without saying so. */
export const INDEX_BUILD_ABANDONED_AFTER_MS = 60 * 60 * 1000

/** What was searched in the prompt, one a line. */
export const SEARCH_HISTORY_FILEPATH = upath.join(APPDATA_DIRPATH, 'search-history.txt')

/** The characters of the text of the path that a search takes at least: fewer would find most paths. */
export const MIN_PATH_CHARS = 2
