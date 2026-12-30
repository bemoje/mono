import type { OwnPackage } from './OwnPackage'
import { cachedPackageJson } from './cachedPackageJson'
import path from 'node:path'
import { toError } from '@bemoje/fn/toError'

/**
 * The package that a file is in: the nearest package.json above it that has a name. A package.json without a name is
 * passed over. Undefined when there is none, and when one on the way is not JSON: then the package of the file
 * is not known.
 */
export function findOwnPackage(filename: string): OwnPackage | undefined {
  for (let dir = path.dirname(path.resolve(filename)); ; dir = path.dirname(dir)) {
    let packageJson
    try {
      packageJson = cachedPackageJson(dir)
    } catch (error) {
      if (error instanceof SyntaxError) {
        return undefined
      }
      throw toError(error)
    }
    if (packageJson?.name !== undefined) {
      return { dir, name: packageJson.name, exports: packageJson.exports }
    }
    if (path.dirname(dir) === dir) {
      return undefined
    }
  }
}
