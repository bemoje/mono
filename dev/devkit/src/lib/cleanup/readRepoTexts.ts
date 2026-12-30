import type { RepoText } from './RepoText'
import { decodeRepoText } from './decodeRepoText'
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
      return { file, ...(await readText(upath.join(root, file))) }
    },
    { concurrency: FILES_READ_AT_ONCE }
  )
}

// Nothing for a directory, or a file gone since it was listed
async function readText(filepath: string): Promise<Omit<RepoText, 'file'>> {
  const stat = await unlessGone(fs.stat(filepath))
  const bytes = stat?.isFile() ? await unlessGone(fs.readFile(filepath)) : undefined
  return bytes ? decodeRepoText(bytes) : {}
}
