import { randomUUID } from 'node:crypto'
import { writeFile } from 'node:fs/promises'
import fs from 'fs-extra'
import { toError } from '@bemoje/object/toError'
import upath from 'upath'

/**
 * Downloads a file and returns its filepath, or the Error if it fails. The file is only created or replaced once the
 * download is complete.
 */
export async function downloadFile(options: { url: string; filepath: string }): Promise<string | Error> {
  const { url, filepath } = options
  const partialFilepath = `${filepath}.${randomUUID()}.partial`
  try {
    const response = await fetch(url)
    if (response.status !== 200) {
      await response.body?.cancel()
      throw new Error(`Status code: ${response.status}`)
    }
    await fs.ensureDir(upath.dirname(partialFilepath))
    await writeFile(partialFilepath, response.body ?? '')
    await fs.rename(partialFilepath, filepath)
    return filepath
  } catch (error) {
    await fs.remove(partialFilepath)
    return toError(error)
  }
}
