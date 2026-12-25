import { forEachAsync } from 'es-toolkit/array/forEachAsync'
import fs from 'fs-extra'
import { listRepoFiles } from '../../repo/files/listRepoFiles'

const FILES_READ_AT_ONCE = 32

/**
 * Replaces the em dash with a hyphen in the files of the repo, and gives `onEdited` each file as it is edited. A file
 * that git lists and that is not on disk is not among them.
 */
export async function replaceEmDashesInRepoFiles(onEdited: (file: string) => void): Promise<void> {
  await forEachAsync(
    listRepoFiles(),
    async (file) => {
      const text = await readTextFile(file)
      if (text === undefined) {
        return
      }
      const replaced = text.replaceAll(String.fromCharCode(8212), '-')
      if (replaced !== text) {
        await fs.writeFile(file, replaced, 'utf8')
        onEdited(file)
      }
    },
    { concurrency: FILES_READ_AT_ONCE }
  )
}

/** The text of a file; undefined for a folder, or a file that is not UTF-8 text (decoding it would change more). */
async function readTextFile(filepath: string): Promise<string | undefined> {
  const stat = await fs.stat(filepath)
  if (!stat.isFile()) {
    return undefined
  }
  const bytes = await fs.readFile(filepath)
  const text = bytes.toString('utf8')
  const isUtf8Text = !text.includes('\0') && Buffer.from(text, 'utf8').equals(bytes)
  return isUtf8Text ? text : undefined
}
