import fs from 'node:fs'
import path from 'node:path'

/**
 * The real path of the directory of the workspace package that an import of `name` from `filename` loads, as node
 * finds it: in the node_modules folder of the file's directory or the nearest one above it. Undefined when there is no
 * such package, when it is installed and not a link to a workspace (its real path is inside a node_modules folder),
 * and when the file is inside the package: a package that imports itself.
 */
export function findWorkspacePackage(name: string, filename: string): string | undefined {
  const file = realpathOrResolved(filename)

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

// A file that is linted from an editor buffer may not be on disk yet: then its path as it is
function realpathOrResolved(filename: string) {
  try {
    return fs.realpathSync(filename)
  } catch {
    return path.resolve(filename)
  }
}
