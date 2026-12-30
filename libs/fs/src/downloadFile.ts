import { randomUUID } from 'node:crypto'
import { writeFile } from 'node:fs/promises'
import fs from 'fs-extra'
import { toError } from '@bemoje/fn/toError'
import upath from 'upath'

/**
 * Downloads a file and returns its filepath, or the Error if it fails. The file is only created or replaced once the
 * download is complete.
 */
export async function downloadFile(options: { url: string; filepath: string }): Promise<string | Error> {
  const { url, filepath } = options
  // Not named after the file, so that it fits also where the file's name is as
  // long as a name can be
  const partialFilepath = upath.join(upath.dirname(filepath), `${randomUUID()}.partial`)
  let response: Response | undefined
  try {
    response = await fetch(url)
    if (response.status !== 200) {
      throw new Error(`Status code: ${response.status}`)
    }
    await fs.ensureDir(upath.dirname(filepath))
    await writeFile(partialFilepath, response.body ?? '')
    await fs.rename(partialFilepath, filepath)
    return filepath
  } catch (error) {
    // What fails to clean up does not hide why the download failed: an errored
    // body cannot be cancelled, and a path that no file can have cannot be
    // removed
    await response?.body?.cancel().catch(ignore)
    await fs.remove(partialFilepath).catch(ignore)
    return toError(error)
  }
}

function ignore(): void {}
