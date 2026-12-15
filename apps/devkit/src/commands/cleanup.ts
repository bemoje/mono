import type { ConsoleLike } from '@bemoje/cli/ConsoleLike'
import { fixIndexTs } from './fix_index_ts'
import { forEachAsync } from 'es-toolkit/array/forEachAsync'
import fs from 'fs-extra'
import { getEmptyWorkspaceFiles } from '@bemoje/monorepo/getEmptyWorkspaceFiles'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { listRepoFiles } from '@bemoje/monorepo/listRepoFiles'
import upath from 'upath'

const FILES_READ_AT_ONCE = 32

/**
 * Runs repo cleanup and quick fixes, in this order: deletes the empty files of the workspaces, replaces the em dash with
 * a hyphen in the files of the repo, and writes the index files of the libs, so that an index never exports a file that
 * was deleted before it.
 */
export async function cleanupAction(ctx: { logger: ConsoleLike }) {
  const { logger } = ctx
  const root = getRepoRootDirpath()
  await deleteEmptyWorkspaceFiles(root, logger)
  await replaceEmDashes(root, logger)
  await fixIndexTs({ isFix: true }, { logger })
}

async function deleteEmptyWorkspaceFiles(root: string, logger: ConsoleLike) {
  for (const file of getEmptyWorkspaceFiles(root)) {
    await fs.remove(upath.join(root, file))
    logger.log(file, '(deleted)')
  }
}

/** A file that git lists and that is not on disk is not among them. */
async function replaceEmDashes(root: string, logger: ConsoleLike) {
  await forEachAsync(
    listRepoFiles(root),
    async (file) => {
      const filepath = upath.join(root, file)
      const text = await readTextFile(filepath)
      if (text === undefined) {
        return
      }
      const replaced = text.replaceAll(String.fromCharCode(8212), '-')
      if (replaced !== text) {
        await fs.writeFile(filepath, replaced, 'utf8')
        logger.log(file, '(edited)')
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
