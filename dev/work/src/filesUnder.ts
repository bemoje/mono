import fs from 'node:fs'
import { isFileSystemError } from './fileSystemError'
import path from 'node:path'
import { toError } from '@bemoje/fn/toError'

/**
 * The files at any depth under `folder`, outside folders named `skipped`. A folder that is gone when it is read, as one
 * moved since it was listed, has none.
 */
export function filesUnder(folder: string, skipped?: string): string[] {
  return entriesOf(folder).flatMap((entry) => {
    const file = path.join(folder, entry.name)
    if (entry.isDirectory()) {
      return entry.name === skipped ? [] : filesUnder(file, skipped)
    }
    return entry.isFile() ? [file] : []
  })
}

function entriesOf(folder: string): fs.Dirent[] {
  try {
    return fs.readdirSync(folder, { withFileTypes: true })
  } catch (error) {
    if (isFileSystemError(error) && error.code === 'ENOENT') {
      return []
    }
    throw toError(error)
  }
}
