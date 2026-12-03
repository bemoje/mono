import PACKAGE_MANAGERS from './PACKAGE_MANAGERS'
import fs from 'node:fs'
import path from 'node:path'

/**
 * The package manager of the repo that a folder is in, as the repo says it: from the folder up, the first folder whose
 * package.json has a `packageManager` field that names one (`"yarn@4.19.0"`), or that has the lock file of one. npm,
 * which comes with node, where nothing says.
 */
export default function findPackageManagerOfFolder(folder: string): keyof typeof PACKAGE_MANAGERS {
  const names = Object.keys(PACKAGE_MANAGERS) as (keyof typeof PACKAGE_MANAGERS)[]
  for (let current = path.resolve(folder); ; current = path.dirname(current)) {
    const field = readPackageManagerField(path.join(current, 'package.json'))
    const found =
      names.find((name) => field?.startsWith(`${name}@`)) ??
      names.find((name) => fs.existsSync(path.join(current, PACKAGE_MANAGERS[name].lockfile)))
    if (found) {
      return found
    }
    if (path.dirname(current) === current) {
      return 'npm'
    }
  }
}

/** The `packageManager` field of a package.json, when it is there and holds a string. */
function readPackageManagerField(filepath: string): string | undefined {
  let json: unknown
  try {
    json = JSON.parse(fs.readFileSync(filepath, 'utf8'))
  } catch {
    return undefined
  }
  const field = json && typeof json === 'object' ? (json as Record<string, unknown>).packageManager : undefined
  return typeof field === 'string' ? field : undefined
}
