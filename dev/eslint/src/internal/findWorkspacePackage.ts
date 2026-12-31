import { isSystemError } from './isSystemError'
import { toError } from '@bemoje/fn/toError'
import fs from 'node:fs'
import path from 'node:path'

/**
 * The real path of the directory of the workspace package that an import of `name` from `filename` loads, as node
 * finds it: in the node_modules directory of the file's directory or the nearest one above it. Undefined when there is no
 * such package, when it is installed and not a link to a workspace (its real path is inside a node_modules directory),
 * and when the file is inside the package: a package that imports itself.
 */
export function findWorkspacePackage(name: string, filename: string): string | undefined {
  const file = realpathOrResolved(filename)

  // Node's own lookup of node_modules/<name>/package.json, by hand:
  // `require.resolve('<name>/package.json')` throws for a package whose
  // `exports` does not name its package.json, and the finder of a package.json
  // that `node:module` has is not stable yet in Node 24 (and gives the path of
  // the link). That finder can replace this loop once Node marks it stable.
  for (let dir = path.dirname(file); ; dir = path.dirname(dir)) {
    const packageDir = path.join(dir, 'node_modules', name)
    if (fs.existsSync(path.join(packageDir, 'package.json'))) {
      const realDir = fs.realpathSync(packageDir)
      const isInstalled = realDir.split(/[/\\]/).includes('node_modules')
      const isSelf = file.startsWith(realDir + path.sep)
      return isInstalled || isSelf ? undefined : realDir
    }
    if (path.dirname(dir) === dir) {
      return undefined
    }
  }
}

// A file that is linted from an editor buffer may not be on disk yet, and a
// block of code in a document is named as if it were in a directory of that
// name: then its path as it is
function realpathOrResolved(filename: string) {
  try {
    return fs.realpathSync(filename)
  } catch (error) {
    if (!isSystemError(error)) {
      throw toError(error)
    }
    return path.resolve(filename)
  }
}
