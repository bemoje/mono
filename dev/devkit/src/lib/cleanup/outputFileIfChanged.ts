import fs from 'fs-extra'
import { resolveWritable } from '../../repo/files/resolveWritable'

/**
 * Writes content to a file only if the file doesn't exist or if the content has changed.
 *
 * @returns The file, when it is written.
 * @throws When the file is outside the directory, or a link leads out of the directory to it.
 */
export async function outputFileIfChanged(
  /** The directory the caller works for. */
  dirpath: string,
  filepath: string,
  content: string
): Promise<string | undefined> {
  if (await fs.pathExists(filepath)) {
    const cur = await fs.readFile(filepath, 'utf8')
    if (cur === content) {
      return
    }
  }
  await fs.outputFile(resolveWritable(dirpath, filepath), content)
  return filepath
}
