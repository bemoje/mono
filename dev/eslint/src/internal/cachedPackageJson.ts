import type { PackageJson } from './PackageJson'
import fs from 'node:fs'
import path from 'node:path'
import { readPackageJson } from './readPackageJson'

// Per package.json: what it held, and what stat said of it then
const cache = new Map<string, { stamp: string; packageJson: PackageJson | undefined }>()

/**
 * The `package.json` of the directory. It is read and parsed again only when stat says that it has changed, so that a
 * long-lived ESLint process, as in an editor, sees the change. Not seen: a rewrite that leaves its inode, size, mtime and ctime as
 * they were, as two of one size within one tick of the file system's clock.
 */
export function cachedPackageJson(dir: string): PackageJson | undefined {
  const file = path.join(dir, 'package.json')
  const stat = fs.statSync(file, { throwIfNoEntry: false })
  if (!stat) {
    return undefined
  }
  const stamp = `${stat.ino}:${stat.size}:${stat.mtimeMs}:${stat.ctimeMs}`
  const cached = cache.get(file)
  if (cached?.stamp === stamp) {
    return cached.packageJson
  }
  const packageJson = readPackageJson(dir)
  cache.set(file, { stamp, packageJson })
  return packageJson
}
