import { CheckFailedError } from '../lib/CheckFailedError'
import type { ConsoleLike } from '@bemoje/cli/ConsoleLike'
import fs from 'fs-extra'
import upath from 'upath'

/**
 * Replaces each em dash with a hyphen in the given files, and says which it changed. A file that is not there (git
 * tracks it, but it is deleted from the folder), or is a folder, is skipped. A file that is not UTF-8 text (an image)
 * is not changed.
 *
 * @param files - From `cwd`.
 * @param cwd - The repo root.
 * @param options.isFix - When false, it changes nothing, and fails if a file has an em dash.
 * @returns The files it changed, in the order given.
 * @throws {CheckFailedError} Naming every file with an em dash, when `isFix` is false.
 */
export async function replaceDashChars(
  files: readonly string[],
  log: ConsoleLike,
  cwd: string,
  { isFix }: { readonly isFix: boolean }
): Promise<string[]> {
  const fixed = await Promise.all(
    files.map((filepath) => {
      return withHyphens(filepath, cwd)
    })
  )
  const found = files.flatMap((filepath, index) => {
    return fixed[index] === undefined ? [] : [{ filepath, res: fixed[index] }]
  })

  if (!isFix) {
    if (found.length) {
      found.forEach(({ filepath }) => {
        return log.error(filepath)
      })
      throw new CheckFailedError(
        `These files have an em dash:\n${found
          .map(({ filepath }) => {
            return filepath
          })
          .join('\n')}`
      )
    }
    return []
  }
  await Promise.all(
    found.map(async ({ filepath, res }) => {
      await fs.writeFile(upath.join(cwd, filepath), res, 'utf8')
      log.info(`Replaced bad dash char in ${filepath}`)
    })
  )
  return found.map(({ filepath }) => {
    return filepath
  })
}

/** The text of a file with a hyphen for each em dash, or undefined when it has none, or is not a UTF-8 text file. */
async function withHyphens(filepath: string, cwd: string): Promise<string | undefined> {
  // A file that git tracks can be deleted from the folder, and a repo inside the repo is listed as its folder
  const isFile = await fs.stat(upath.join(cwd, filepath)).then(
    (stat) => {
      return stat.isFile()
    },
    () => {
      return false
    }
  )
  if (!isFile) {
    return undefined
  }
  const bytes = await fs.readFile(upath.join(cwd, filepath))
  const src = bytes.toString('utf8')
  // Not UTF-8 text: decoding it would change more than the dashes
  if (src.includes('\0') || !Buffer.from(src, 'utf8').equals(bytes)) {
    return undefined
  }
  const res = src.replaceAll(String.fromCharCode(8212), '-')
  return src === res ? undefined : res
}
