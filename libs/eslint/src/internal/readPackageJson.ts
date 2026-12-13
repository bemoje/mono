import type { PackageJson } from './PackageJson'
import path from 'node:path'
import { readJsonIfThere } from './readJsonIfThere'

/**
 * The name and the `exports` of the package.json of a folder, or undefined when it has none. `exports` that are one
 * path are those of the index (`'.'`). Throws a SyntaxError when it is not JSON.
 *
 * @param read - How the file is read: by default as UTF-8 from disk.
 */
export function readPackageJson(dir: string, read?: (file: string) => string): PackageJson | undefined {
  const json = readJsonIfThere(path.join(dir, 'package.json'), read)
  if (json === undefined) {
    return undefined
  }
  const { name, exports }: Record<string, unknown> = isRecord(json) ? json : {}
  return { name: typeof name === 'string' ? name : undefined, exports: exportsByPath(exports) }
}

function exportsByPath(exports: unknown): Readonly<Record<string, unknown>> {
  if (typeof exports === 'string') {
    return { '.': exports }
  }
  return isRecord(exports) ? exports : {}
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}
