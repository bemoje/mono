import fs from 'fs-extra'
import os from 'node:os'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'
import { resolveWritable } from '../../repo/files/resolveWritable'
import upath from 'upath'

/**
 * Runs `use` with the path of an npm config file that authenticates with the variable of the npm token, and removes the file
 * when it is done, also when it failed. The file names the variable: npm expands it from the environment, so the token
 * is in no file.
 */
export async function withNpmUserconfig<T>(use: (userconfig: string) => Promise<T>): Promise<T> {
  const dirpath = fs.mkdtempSync(upath.join(os.tmpdir(), 'npm-publish-'))
  const userconfig = resolveWritable(dirpath, 'publish.npmrc')
  fs.writeFileSync(userconfig, '//registry.npmjs.org/:_authToken=${NPM_TOKEN}\n')
  try {
    return await use(userconfig)
  } finally {
    await removeWhenFree(dirpath)
  }
}
