import { afterAll } from 'vitest'
import { forgetVariables } from './forgetVariables'
import fs from 'node:fs'
import os from 'node:os'
import upath from 'upath'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'

/**
 * Makes bfind keep its data in a temp directory, which is deleted after the tests of the file, and read no variable of
 * the machine, nor the profile of bash there. The directory is the home directory too, which an index includes by
 * default. Gives the path of the directory of the data there. To be called in `vi.hoisted`, so before the imports of
 * the test: `constants.ts` reads where the app data is when it is imported. Throws when bfind would still write or walk
 * elsewhere, as in the config, the index and the files of whoever runs the tests.
 */
export async function useTempAppData(): Promise<string> {
  const root = upath.toUnix(fs.realpathSync.native(fs.mkdtempSync(upath.join(os.tmpdir(), 'bfind-appdata-'))))
  process.env.APPDATA = root
  // where the profile of bash is, and what an index includes by default
  process.env.HOME = root
  process.env.USERPROFILE = root
  forgetVariables()
  const { APPDATA_DIRPATH } = await import('../../src/constants')
  if (!APPDATA_DIRPATH.startsWith(`${root}/`)) {
    throw new Error(`bfind keeps its data in ${APPDATA_DIRPATH}, not in the temp directory of the test: ${root}`)
  }
  const { getHomeDirectory } = await import('@bemoje/os/getHomeDirectory')
  if (getHomeDirectory() !== root) {
    throw new Error(`The home directory of the test is ${getHomeDirectory()}, not its temp directory: ${root}`)
  }
  afterAll(() => {
    return removeWhenFree(root)
  })
  return APPDATA_DIRPATH
}
