import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextAny } from '@bemoje/cli/RunContextAny'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { fixIndexTs } from './fix_index_ts'
import { forEachAsync } from 'es-toolkit/array/forEachAsync'
import fs from 'fs-extra'
import { getEmptyWorkspaceFiles } from '@bemoje/monorepo/getEmptyWorkspaceFiles'
import { listRepoFiles } from '@bemoje/monorepo/listRepoFiles'

const FILES_READ_AT_ONCE = 32

/**
 * Runs repo cleanup and quick fixes, in this order: deletes the empty files of the workspaces, replaces the em dash with
 * a hyphen in the files of the repo, and writes the index files of the libs, so that an index never exports a file that
 * was deleted before it.
 */
export async function cleanupAction(ctx: RunContextOf<DevkitCommands['cleanup']>) {
  await deleteEmptyWorkspaceFiles(ctx)
  await replaceEmDashes(ctx)
  await fixIndexTs({ isFix: true }, ctx)
}

async function deleteEmptyWorkspaceFiles({ logger }: RunContextAny) {
  for (const file of getEmptyWorkspaceFiles()) {
    await fs.remove(file)
    logger.log(file, '(deleted)')
  }
}

/** A file that git lists and that is not on disk is not among them. */
async function replaceEmDashes({ logger }: RunContextAny) {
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
