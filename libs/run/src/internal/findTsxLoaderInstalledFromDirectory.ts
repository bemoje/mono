import { createRequire } from 'node:module'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

/**
 * The file URL of tsx, for `node --import`: the tsx installed in the directory or a directory above it, as node finds a
 * package.
 *
 * @throws If tsx is not installed there.
 */
export function findTsxLoaderInstalledFromDirectory(directory: string): string {
  const absoluteDirectory = path.resolve(directory)
  try {
    return pathToFileURL(createRequire(path.join(absoluteDirectory, 'package.json')).resolve('tsx')).href
  } catch (error) {
    throw new Error(
      `A TypeScript file is run with tsx, which is not installed in ${absoluteDirectory} or a directory above it.`,
      {
        cause: error,
      }
    )
  }
}
