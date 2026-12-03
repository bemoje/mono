import type { Logger } from '@bemoje/node/createLogger'
import { RepoFolder } from '@bemoje/monorepo/RepoFolder'
import { WorkspaceFolder } from '@bemoje/monorepo/WorkspaceFolder'
import cp from 'child_process'
import fs from 'fs-extra'
import upath from 'upath'

// What is built or installed, also when a .gitignore leaves it out
const SKIPPED_FOLDERS = new Set<string>([
  WorkspaceFolder.build,
  RepoFolder.dist,
  RepoFolder.yarn,
  RepoFolder.nodeModules,
])

/**
 * Replaces each em dash with a hyphen in the files of the repo: the files git tracks, and the new ones it does not
 * ignore, dot folders such as .changeset and .claude included. What git ignores is left alone (local files, the
 * checkouts in .claude/worktrees), and so is what is built or installed: dist, .dist (the finished builds and the
 * coverage report), .yarn and node_modules. A file that is not UTF-8 text (an image) is not changed.
 *
 * @param cwd - The folder whose files are fixed, in a git repo. Defaults to the current working directory: the repo
 * root, which devkit enters before it runs a command (`enterRepoRoot`), wherever in the repo it is started.
 * @throws {Error} If git cannot list the files.
 */
export async function fixDashCharsAction(
  _opts: unknown,
  { logger: log }: { logger: Logger },
  cwd: string = process.cwd()
) {
  const filepaths = cp
    .execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], {
      cwd,
      encoding: 'utf8',
      maxBuffer: 256 * 1024 * 1024,
    })
    .split('\0')
    .filter((filepath) => filepath && !filepath.split('/').some((segment) => SKIPPED_FOLDERS.has(segment)))

  await replaceDashChars(filepaths, log, cwd)
}

/**
 * Replaces each em dash with a hyphen in the given files, and says which it changed. A file that is not there (git
 * tracks it, but it is deleted from the folder), or is a folder, is skipped. A file that is not UTF-8 text (an image)
 * is not changed.
 *
 * @param files - From `cwd`.
 * @param cwd - Defaults to the current working directory: the repo root, which devkit enters before it runs a
 * command.
 * @returns The files it changed, in the order given.
 */
export async function replaceDashChars(
  files: readonly string[],
  log: Logger,
  cwd: string = process.cwd()
): Promise<string[]> {
  const dash = String.fromCharCode(8212)

  const promises = files.map(async (filepath) => {
    const absolute = upath.join(cwd, filepath)
    // A file that git tracks can be deleted from the folder, and a repo inside the repo is listed as its folder
    const isFile = await fs.stat(absolute).then(
      (stat) => stat.isFile(),
      () => false
    )
    if (!isFile) {
      return false
    }
    const bytes = await fs.readFile(absolute)
    const src = bytes.toString('utf8')
    // Not UTF-8 text: decoding it would change more than the dashes
    if (src.includes('\0') || !Buffer.from(src, 'utf8').equals(bytes)) {
      return false
    }
    const res = src.replaceAll(dash, '-')
    if (src === res) {
      return false
    }
    await fs.writeFile(absolute, res, 'utf8')
    log.info(`Replaced bad dash char in ${filepath}`)
    return true
  })

  const isChanged = await Promise.all(promises)
  return files.filter((_, index) => isChanged[index])
}
