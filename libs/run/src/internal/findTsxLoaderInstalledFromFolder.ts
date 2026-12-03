import { createRequire } from 'node:module'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

/**
 * The file URL of tsx, for `node --import`: the tsx installed in the folder or a folder above it, as node finds a
 * package.
 *
 * @throws {Error} If tsx is not installed there.
 */
export default function findTsxLoaderInstalledFromFolder(folder: string): string {
  const absoluteFolder = path.resolve(folder)
  try {
    return pathToFileURL(createRequire(path.join(absoluteFolder, 'package.json')).resolve('tsx')).href
  } catch (error) {
    throw new Error(
      `A TypeScript file is run with tsx, which is not installed in ${absoluteFolder} or a folder above it.`,
      {
        cause: error,
      }
    )
  }
}
