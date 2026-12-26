import { getAppDataPath } from '@bemoje/os/getAppDataPath'
import upath from 'upath'

/** The directory where the app stores its data. */
const APPDATA_DIRPATH = getAppDataPath('bemoje', 'open-repo')

/** The path to the config file. */
export const CONFIG_FILEPATH = upath.join(APPDATA_DIRPATH, 'config.json')

/** Copies of the config, each named by when it was taken. */
export const CONFIG_HISTORY_DIRPATH = upath.join(APPDATA_DIRPATH, 'config-history')

/** The maximum number of config history files to keep. */
export const CONFIG_HISTORY_MAX = 50
