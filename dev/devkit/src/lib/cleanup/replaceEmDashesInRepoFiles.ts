import { findLinksInPath } from '../../repo/files/findLinksInPath'
import { forEachAsync } from 'es-toolkit/array/forEachAsync'
import fs from 'fs-extra'
import { getRepoRootDirpath } from '../../repo/workspaces/getRepoRootDirpath'
import { listRepoFiles } from '../../repo/files/listRepoFiles'
import { resolveWritable } from '../../repo/files/resolveWritable'
import { unlessGone } from './unlessGone'
import upath from 'upath'

const FILES_READ_AT_ONCE = 32

/**
 * Replaces the em dash with a hyphen in the files of the repo. A file that git lists and that is not on disk is not
 * among them. One that is a link or behind one is not edited: what the link leads to is a file of its own, or of someone
 * else.
 */
export async function replaceEmDashesInRepoFiles({
  onEdited,
  onSkipped,
}: {
  onEdited: (file: string) => void
  /** Given a file with an em dash that is not edited, and the link. */
  onSkipped: (file: string, link: string) => void
}): Promise<void> {
  const root = getRepoRootDirpath()
  await forEachAsync(
    listRepoFiles(),
    async (file) => {
      const text = await readTextFile(upath.join(root, file))
      if (text === undefined) {
        return
      }
      const replaced = text.replaceAll(String.fromCharCode(8212), '-')
      if (replaced === text) {
        return
      }
      const [link] = findLinksInPath(root, file)
      if (link) {
        onSkipped(file, link)
        return
      }
      await fs.writeFile(resolveWritable(root, file), replaced, 'utf8')
      onEdited(file)
    },
    { concurrency: FILES_READ_AT_ONCE }
  )
}

// The text of a file; undefined for a directory, a file gone since it
// was listed,
// or one that is not UTF-8 text (decoding it would change more)
async function readTextFile(filepath: string): Promise<string | undefined> {
  const stat = await unlessGone(fs.stat(filepath))
  const bytes = stat?.isFile() ? await unlessGone(fs.readFile(filepath)) : undefined
  if (!bytes) {
    return undefined
  }
  const text = bytes.toString('utf8')
  const isUtf8Text = !text.includes('\0') && Buffer.from(text, 'utf8').equals(bytes)
  return isUtf8Text ? text : undefined
}
