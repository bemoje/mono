import { CheckFailedError } from '../lib/CheckFailedError'
import type { ConsoleLike } from '@bemoje/cli/ConsoleLike'
import fs from 'fs-extra'
import upath from 'upath'

/**
 * Deletes the files among those given that are empty (0 bytes), and says which. A file that is not there, or a folder,
 * is skipped.
 *
 * @param files - From `cwd`.
 * @param cwd - The repo root.
 * @param options.isFix - When false, it deletes nothing, and fails if a file is empty.
 * @returns The files it deleted, in the order given.
 * @throws {CheckFailedError} Naming every empty file, when `isFix` is false.
 */
export async function removeEmptyFiles(
  files: readonly string[],
  log: ConsoleLike,
  cwd: string,
  { isFix }: { readonly isFix: boolean }
): Promise<string[]> {
  const empty: string[] = []
  for (const file of files) {
    const stat = await fs.stat(upath.resolve(cwd, file)).catch(() => {})
    if (stat?.isFile() && stat.size === 0) {
      empty.push(file)
    }
  }

  if (!isFix) {
    if (empty.length) {
      empty.forEach((file) => {
        return log.error(file)
      })
      throw new CheckFailedError(`These files are empty:\n${empty.join('\n')}`)
    }
    return []
  }
  for (const file of empty) {
    log.info('Deleting empty file:', file)
    await fs.remove(upath.resolve(cwd, file))
  }
  return empty
}
