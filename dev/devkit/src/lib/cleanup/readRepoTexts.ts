import type { RepoText } from './RepoText'
import fs from 'fs-extra'
import { getRepoRootDirpath } from '../../repo/workspaces/getRepoRootDirpath'
import { listRepoFiles } from '../../repo/files/listRepoFiles'
import { mapAsync } from 'es-toolkit/array/mapAsync'
import { unlessGone } from './unlessGone'
import upath from 'upath'

const FILES_READ_AT_ONCE = 32

/** The files of the repo, each with its text, read once for every step that looks into them. */
export async function readRepoTexts(): Promise<RepoText[]> {
  const root = getRepoRootDirpath()
  return await mapAsync(
    listRepoFiles(),
    async (file) => {
      return { file, text: await readTextFile(upath.join(root, file)) }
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
