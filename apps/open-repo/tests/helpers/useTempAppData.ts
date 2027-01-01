import { afterAll } from 'vitest'
import fs from 'node:fs'
import os from 'node:os'
import upath from 'upath'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'

/**
 * Makes open-repo keep its data in a temp directory, which is deleted after the tests of the file, and read no variable
 * of the machine. To be called in `vi.hoisted`, so before the imports of the test: `constants.ts` reads where the app
 * data is when it is imported. Throws when open-repo would still write elsewhere, as to the config of whoever runs the
 * tests.
 */
export async function useTempAppData(): Promise<void> {
  const root = upath.toUnix(fs.realpathSync.native(fs.mkdtempSync(upath.join(os.tmpdir(), 'open-repo-appdata-'))))
  process.env.APPDATA = root
  forgetVariables()
  const { CONFIG_FILEPATH } = await import('../../src/constants')
  if (!CONFIG_FILEPATH.startsWith(`${root}/`)) {
    throw new Error(`open-repo keeps its config in ${CONFIG_FILEPATH}, not in the temp directory: ${root}`)
  }
  afterAll(() => {
    return removeWhenFree(root)
  })
}

// those of open-repo that the machine has, which would be values of its options
function forgetVariables(): void {
  for (const name of Object.keys(process.env)) {
    if (name.toUpperCase().startsWith('OPEN_REPO_')) {
      Reflect.deleteProperty(process.env, name)
    }
  }
}
