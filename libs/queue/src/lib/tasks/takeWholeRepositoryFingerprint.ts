import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
/**
 * The fingerprint of the whole repository, for a task that reads every file of it (`readsWholeRepository`): taken from
 * git, so it is cheap and exact for everything git sees. It is the commit that is checked out and, for every file that
 * differs from it or is not tracked (and not ignored), its path, its status and the hash of its content, a deleted file
 * as deleted; a submodule or a repository of its own inside it, by that repository's fingerprint. Files git ignores are
 * not in it. Measured on this repository (about 4,100 files, 73 of them changed or new) on Windows, 2026-11-27 (pull
 * request 118): 95 to 115 ms, three runs of git and the hashes of the changed files.
 */
import { spawnSync } from 'node:child_process'

/** The fingerprint of the working tree; or, when git cannot give one, why. */
export type WholeRepositoryFingerprint = { readonly fingerprint: string } | { readonly whyUnavailable: string }

/** How much git may print of the status of a working tree: far more than any real one. */
const LARGEST_GIT_OUTPUT_BYTES = 512 * 1024 * 1024

/** The content hash of a file that git lists as deleted, or that is gone by the time it is read. */
const DELETED_FILE_HASH = 'deleted'

/**
 * The fingerprint of the working tree that `rootFolder` is in, over the files under `rootFolder`, their paths relative
 * to it with forward slashes. `leftOutFiles` are not in it: the run record, which the runner writes after every pass,
 * where git does not ignore it.
 */
export function takeWholeRepositoryFingerprint(
  rootFolder: string,
  leftOutFiles: readonly string[] = []
): WholeRepositoryFingerprint {
  const leftOut = new Set(leftOutFiles.map((file) => comparablePath(path.resolve(rootFolder, file))))
  const runGit = (gitArguments: readonly string[]) =>
    spawnSync('git', gitArguments, { cwd: rootFolder, maxBuffer: LARGEST_GIT_OUTPUT_BYTES, windowsHide: true })
  const topLevel = runGit(['rev-parse', '--show-toplevel'])
  if (topLevel.error) {
    return { whyUnavailable: `git could not be started (${topLevel.error.message}), so the repository is unseen` }
  }
  if (topLevel.status !== 0) {
    return { whyUnavailable: `${rootFolder} is not in a git checkout` }
  }
  const topLevelFolder = topLevel.stdout.toString('utf8').trim()
  const head = runGit(['rev-parse', '--verify', '--quiet', 'HEAD'])
  // A repository with no commit yet: every file is then listed as untracked
  const checkedOutCommit = head.status === 0 ? head.stdout.toString('utf8').trim() : 'no commit'
  const status = runGit(['status', '--porcelain=v1', '-z', '--untracked-files=all', '--', '.'])
  if (status.status !== 0) {
    return { whyUnavailable: `git status failed: ${status.stderr.toString('utf8').trim().split('\n')[0] ?? ''}` }
  }

  const changedFiles: [relativePath: string, gitStatus: string, contentHash: string][] = []
  const fields = status.stdout.toString('utf8').split('\0')
  for (let index = 0; index < fields.length; index++) {
    const field = fields[index] ?? ''
    if (field.length < 4) {
      continue
    }
    // Each field is two letters of status, a space and the path from the top of the checkout
    const gitStatus = field.slice(0, 2)
    const pathFromTopLevel = field.slice(3)
    // A rename or a copy is followed by a field of its own, the path it came from
    if (gitStatus.includes('R') || gitStatus.includes('C')) {
      const originalPath = fields[++index] ?? ''
      changedFiles.push([relativeToRoot(rootFolder, topLevelFolder, originalPath), 'from', DELETED_FILE_HASH])
    }
    const fullPath = path.resolve(topLevelFolder, pathFromTopLevel)
    if (leftOut.has(comparablePath(fullPath))) {
      continue
    }
    const contentHash = gitStatus.includes('D') ? DELETED_FILE_HASH : hashContent(fullPath)
    changedFiles.push([relativeToRoot(rootFolder, topLevelFolder, pathFromTopLevel), gitStatus, contentHash])
  }
  changedFiles.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
  const fingerprint = createHash('sha256').update(JSON.stringify({ checkedOutCommit, changedFiles })).digest('hex')
  return { fingerprint }
}

/** A full path in a form that two spellings of one file share: in lower case on Windows. */
const comparablePath = (fullPath: string) => (process.platform === 'win32' ? fullPath.toLowerCase() : fullPath)

/** A path that git gives from the top of the checkout, relative to the root, with forward slashes. */
function relativeToRoot(rootFolder: string, topLevelFolder: string, pathFromTopLevel: string): string {
  return path.relative(rootFolder, path.resolve(topLevelFolder, pathFromTopLevel)).replaceAll('\\', '/')
}

/**
 * A file's content hash; for a folder that git lists as one entry (a submodule, or a repository of its own inside this
 * one), the fingerprint of that repository, since git does not look inside it; `deleted` when it cannot be read (a file
 * gone since).
 */
function hashContent(file: string): string {
  if (fs.statSync(file, { throwIfNoEntry: false })?.isDirectory()) {
    const nested = takeWholeRepositoryFingerprint(file)
    return 'fingerprint' in nested ? `repository ${nested.fingerprint}` : DELETED_FILE_HASH
  }
  try {
    return createHash('sha256').update(fs.readFileSync(file)).digest('hex')
  } catch {
    return DELETED_FILE_HASH
  }
}
