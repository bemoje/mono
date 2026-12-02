import fs from 'fs-extra'
import { getAppDataPath } from '@bemoje/os/getAppDataPath'
import pathe from 'pathe'

export const APPDATA_PATH = getAppDataPath('bemoje', 'linkedin-resume')
export const CONFIG_PATH = pathe.join(APPDATA_PATH, 'config.json')
export const DIST_PATH = pathe.join(APPDATA_PATH, 'dist')
export const SCRAPE_PATH = pathe.join(APPDATA_PATH, 'scrape')
export const CHROME_PROFILE_PATH = pathe.join(APPDATA_PATH, '.chrome-profile')

fs.ensureDirSync(DIST_PATH)
fs.ensureDirSync(SCRAPE_PATH)
