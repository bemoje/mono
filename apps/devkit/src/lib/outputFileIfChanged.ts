import type { Logger } from '@bemoje/node/Logger'
import fs from 'fs-extra'
import { toCwdRelative } from '@bemoje/path/toCwdRelative'

/**
 * Writes content to a file only if the file doesn't exist or if the content has changed.
 *
 * @param options.isFix - Default true. When false, it writes nothing.
 * @returns The file, when it is (or with `isFix` false, would be) written.
 */
export async function outputFileIfChanged(
  filepath: string,
  content: string,
  logger?: Logger,
  options: { readonly isFix?: boolean } = {}
): Promise<string | undefined> {
  if (await fs.pathExists(filepath)) {
    const cur = await fs.readFile(filepath, 'utf8')
    if (cur === content) {
      return
    }
  }
  if (options.isFix === false) {
    return filepath
  }
  await fs.outputFile(filepath, content)
  logger?.log(toCwdRelative(filepath))
  return filepath
}
