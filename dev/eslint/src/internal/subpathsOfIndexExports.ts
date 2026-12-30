import { exportChains } from './exportChains'
import fs from 'node:fs'
import path from 'node:path'
import { readPackageJson } from './readPackageJson'
import { toError } from '@bemoje/fn/toError'

// Per package directory: what was found, and the mtime of every file that was
// read or looked for to find it (none for a file that was not there)
const cache = new Map<string, { mtimes: Map<string, number | undefined>; subpaths: Map<string, string> }>()

/**
 * Of each name that the index of a package exports (its `exports['.']` in package.json), the subpath (`'helpers'` for
 * `'./helpers'`) of the deepest file on the name's way from the index that has a subpath of its own and exports the
 * name by the same name. A name with no such file is not in the map.
 *
 * Kept for as long as no file that was read for it (package.json included) has changed, and no file has appeared where
 * a re-export looked for one, so that a long-lived ESLint process, as in an editor, sees new exports.
 */
export function subpathsOfIndexExports(packageDir: string): Map<string, string> {
  const cached = cache.get(packageDir)
  if (
    cached &&
    [...cached.mtimes].every(([file, mtime]) => {
      return fs.statSync(file, { throwIfNoEntry: false })?.mtimeMs === mtime
    })
  ) {
    return cached.subpaths
  }

  const mtimes = new Map<string, number | undefined>()
  const read = (file: string) => {
    const { mtimeMs } = fs.statSync(file)
    const content = fs.readFileSync(file, 'utf8')
    mtimes.set(file, mtimeMs)
    return content
  }
  const exists = (file: string) => {
    const stat = fs.statSync(file, { throwIfNoEntry: false })
    if (!mtimes.has(file)) {
      mtimes.set(file, stat?.mtimeMs)
    }
    return stat?.isFile() ?? false
  }

  const subpaths = findSubpaths(packageDir, read, exists)
  cache.set(packageDir, { mtimes, subpaths })
  return subpaths
}

function findSubpaths(packageDir: string, read: (file: string) => string, exists: (file: string) => boolean) {
  const subpaths = new Map<string, string>()

  // Only string values count: a subpath with conditions, or with a `*` in it,
  // is not one file
  const exports = readExports(packageDir, read)
  const index = exports['.']
  if (typeof index !== 'string') {
    return subpaths
  }
  const subpathOfFile = new Map<string, string>()
  for (const [key, value] of Object.entries(exports)) {
    if (key.startsWith('./') && !key.includes('*') && typeof value === 'string') {
      subpathOfFile.set(path.resolve(packageDir, value), key.slice(2))
    }
  }

  // The index itself is never the answer, and a file that exports the name by
  // another name is not either: an import from there would have to be written
  // differently.
  const indexFile = path.resolve(packageDir, index)
  for (const [name, chain] of exportChains(indexFile, read, exists)) {
    const subpath = chain
      .filter((link) => {
        return link.file !== indexFile && link.name === name
      })
      .map((link) => {
        return subpathOfFile.get(link.file)
      })
      .findLast((found) => {
        return found !== undefined
      })
    if (subpath !== undefined) {
      subpaths.set(name, subpath)
    }
  }
  return subpaths
}

// A package.json that is not there or not JSON has no exports
function readExports(packageDir: string, read: (file: string) => string): Readonly<Record<string, unknown>> {
  try {
    return readPackageJson(packageDir, read)?.exports ?? {}
  } catch (error) {
    if (error instanceof SyntaxError) {
      return {}
    }
    throw toError(error)
  }
}
