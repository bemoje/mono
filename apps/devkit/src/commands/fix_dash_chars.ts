import { CheckFailedError } from '../lib/CheckFailedError'
import type { Logger } from '@bemoje/node/Logger'
import { RepoFolder } from '@bemoje/monorepo/RepoFolder'
import { WorkspaceFolder } from '@bemoje/monorepo/WorkspaceFolder'
import fs from 'fs-extra'
import { runProgramSync } from '@bemoje/run/runProgramSync'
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
  const filepaths = runProgramSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], {
    cwd,
    stripFinalNewline: false,
  })
    .stdout.split('\0')
    .filter((filepath) => filepath && !filepath.split('/').some((segment) => SKIPPED_FOLDERS.has(segment)))

  await replaceDashChars(filepaths, log, cwd, { isFix: true })
}

/**
 * Replaces each em dash with a hyphen in the given files, and says which it changed. A file that is not there (git
 * tracks it, but it is deleted from the folder), or is a folder, is skipped. A file that is not UTF-8 text (an image)
 * is not changed.
 *
 * @param files - From `cwd`.
 * @param cwd - Defaults to the current working directory: the repo root, which devkit enters before it runs a
 * command.
 * @param options.isFix - Default false: it changes nothing, and fails if a file has an em dash.
 * @returns The files it changed, in the order given.
 * @throws {CheckFailedError} Naming every file with an em dash, when `isFix` is false.
 */
export async function replaceDashChars(
  files: readonly string[],
  log: Logger,
  cwd: string = process.cwd(),
  options: { readonly isFix?: boolean } = {}
): Promise<string[]> {
  const { isFix = false } = options
  const fixed = await Promise.all(files.map((filepath) => withHyphens(filepath, cwd)))
  const found = files.flatMap((filepath, index) =>
    fixed[index] === undefined ? [] : [{ filepath, res: fixed[index] }]
  )

  if (!isFix) {
    if (found.length) {
      found.forEach(({ filepath }) => log.error(filepath))
      throw new CheckFailedError(
        `These files have an em dash:\n${found.map(({ filepath }) => filepath).join('\n')}`
      )
    }
    return []
  }
  await Promise.all(
    found.map(async ({ filepath, res }) => {
      await fs.writeFile(upath.join(cwd, filepath), res, 'utf8')
      log.info(`Replaced bad dash char in ${filepath}`)
    })
  )
  return found.map(({ filepath }) => filepath)
}

/** The text of a file with a hyphen for each em dash, or undefined when it has none, or is not a UTF-8 text file. */
async function withHyphens(filepath: string, cwd: string): Promise<string | undefined> {
  // A file that git tracks can be deleted from the folder, and a repo inside the repo is listed as its folder
  const isFile = await fs.stat(upath.join(cwd, filepath)).then(
    (stat) => stat.isFile(),
    () => false
  )
  if (!isFile) {
    return undefined
  }
  const bytes = await fs.readFile(upath.join(cwd, filepath))
  const src = bytes.toString('utf8')
  // Not UTF-8 text: decoding it would change more than the dashes
  if (src.includes('\0') || !Buffer.from(src, 'utf8').equals(bytes)) {
    return undefined
  }
  const res = src.replaceAll(String.fromCharCode(8212), '-')
  return src === res ? undefined : res
}
