import type { RepoText } from './RepoText'
import { findLinksInPath } from '../../repo/files/findLinksInPath'
import { forEachAsync } from 'es-toolkit/array/forEachAsync'
import fs from 'fs-extra'
import { getRepoRootDirpath } from '../../repo/workspaces/getRepoRootDirpath'
import { resolveWritable } from '../../repo/files/resolveWritable'

const FILES_WRITTEN_AT_ONCE = 32
const EM_DASH = String.fromCharCode(8212)

/**
 * Replaces the em dash with a hyphen in the UTF-8 files of the repo. One that is a link or behind one is not edited:
 * what the link leads to is a file of its own, or of someone else.
 */
export async function replaceEmDashesInRepoFiles({
  files,
  onEdited,
  onSkipped,
}: {
  files: readonly RepoText[]
  onEdited: (file: string) => void
  /** Given a file with an em dash that is not edited, and the link. */
  onSkipped: (file: string, link: string) => void
}): Promise<void> {
  const root = getRepoRootDirpath()
  await forEachAsync(
    files,
    async ({ file, text, isUtf8 }) => {
      if (!isUtf8 || !text?.includes(EM_DASH)) {
        return
      }
      const [link] = findLinksInPath(root, file)
      if (link) {
        onSkipped(file, link)
        return
      }
      await fs.writeFile(resolveWritable(root, file), text.replaceAll(EM_DASH, '-'), 'utf8')
      onEdited(file)
    },
    { concurrency: FILES_WRITTEN_AT_ONCE }
  )
}
