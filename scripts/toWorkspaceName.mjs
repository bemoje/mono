import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'

const libsDir = fileURLToPath(new URL('../libs/', import.meta.url))

/**
 * Lets a lib be referred to by its dirname: 'string' becomes '@mono/string'.
 * Dirnames in libs/ equal their package name without the '@mono/' scope. Anything else is returned as is.
 *
 * @param {string} name
 */
export function toWorkspaceName(name) {
  return name === 'scripts' || existsSync(join(libsDir, name, 'package.json')) ? `@mono/${name}` : name
}
