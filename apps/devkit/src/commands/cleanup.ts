import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContext } from '@bemoje/cli/RunContext'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { fixIndexTs } from './fix_index_ts'
import { forEachAsync } from 'es-toolkit/array/forEachAsync'
import fs from 'fs-extra'
import { getEmptyWorkspaceFiles } from '@bemoje/monorepo/getEmptyWorkspaceFiles'
import { findLeftoverWorktreeFolders } from '../lib/findLeftoverWorktreeFolders'
import { listRepoFiles } from '@bemoje/monorepo/listRepoFiles'
import { runProgramSync } from '@bemoje/run/runProgramSync'
import upath from 'upath'

const FILES_READ_AT_ONCE = 32

/**
 * Runs repo cleanup and quick fixes, in this order: deletes the empty files of the workspaces, removes the folders that
 * removed worktrees left behind, replaces the em dash with a hyphen in the files of the repo, and writes the index
 * files of the libs, so that an index never exports a file that was deleted before it.
 */
export async function cleanupAction(ctx: RunContextOf<DevkitCommands['cleanup']>) {
  await deleteEmptyWorkspaceFiles(ctx)
  await removeLeftoverWorktreeFolders(ctx)
  await replaceEmDashes(ctx)
  await fixIndexTs({ isFix: true }, ctx)
}

async function deleteEmptyWorkspaceFiles(ctx: RunContext) {
  for (const file of getEmptyWorkspaceFiles()) {
    await fs.remove(file)
    ctx.logger.log(file, '(deleted)')
  }
}

/**
 * A worktree removed while files were in use leaves its folder, with node_modules. A folder that cannot be removed
 * is logged and left for the next run.
 */
async function removeLeftoverWorktreeFolders(ctx: RunContext) {
  const main = findMainCheckout()
  const dir = upath.join(main, '.claude/worktrees')
  const folders = []
  for (const name of await fs.readdir(dir).catch(() => {
    return []
  })) {
    const path = upath.join(dir, name)
    if ((await fs.stat(path)).isDirectory()) {
      folders.push({ path, entryCount: (await fs.readdir(path)).length })
    }
  }
  const { stdout } = runProgramSync('git', ['worktree', 'list', '--porcelain'], { cwd: main })
  const leftovers = findLeftoverWorktreeFolders(folders, String(stdout))
  for (const path of leftovers) {
    try {
      await fs.remove(path)
      ctx.logger.log(path, '(deleted)')
    } catch (error) {
      ctx.logger.log(path, '(not deleted, in use)', error instanceof Error ? error.message : error)
    }
  }
  if (leftovers.length) {
    runProgramSync('git', ['worktree', 'prune'], { cwd: main })
  }
}

/** The main checkout of the repo: worktrees are made under it, whichever worktree this runs in. */
function findMainCheckout(): string {
  const { stdout } = runProgramSync('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'])
  return upath.dirname(upath.toUnix(String(stdout).trim()))
}

/** A file that git lists and that is not on disk is not among them. */
async function replaceEmDashes(ctx: RunContext) {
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
        ctx.logger.log(file, '(edited)')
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
