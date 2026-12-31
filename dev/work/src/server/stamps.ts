import { DEV_REF } from '../git/branches'
import { ORIGIN_DEV_REF } from '../git/branches'
import { filesUnder } from '../filesUnder'
import fs from 'node:fs'
import path from 'node:path'
import { unlessGone } from '../unlessGone'

// A stamp is a text of all that something kept was made of, read without git:
// another text means it is to be made again

const GIT_DIRECTORY = '.git'
const LINKED_DIRECTORY_PATTERN = /^gitdir: (.+?)\s*$/m
const SYMBOLIC_REF_PATTERN = /^ref: (\S+)/

/**
 * Which file each of the files of `root` is, when it was written and its size, as one text: another text means one has
 * changed, also one replaced by another of the same size at the same moment.
 */
export function fingerprint(root: string, files: readonly string[]): string {
  return files
    .map((file) => {
      const stats = fs.statSync(path.resolve(root, file), { throwIfNoEntry: false, bigint: true })
      return stats ? `${file}:${stats.ino}:${stats.mtimeNs}:${stats.size}` : `${file}:none`
    })
    .join('|')
}

/**
 * Everything that says where the branches of the main checkout are, those of its origin and the heads of its worktrees
 * too, with the address of the origin: what a log of all of them is read from.
 */
export function refsStamp(mainCheckout: string): string {
  const git = path.join(mainCheckout, GIT_DIRECTORY)
  const worktrees = path.join(git, 'worktrees')
  const heads = fs.existsSync(worktrees)
    ? fs.readdirSync(worktrees).map((name) => {
        return path.join(worktrees, name, 'HEAD')
      })
    : []
  const own = ['HEAD', 'config', 'packed-refs'].map((name) => {
    return path.join(git, name)
  })
  return [...own, ...filesUnder(path.join(git, 'refs')), ...heads]
    .map((file) => {
      return `${path.relative(git, file)}:${textOf(file)}`
    })
    .join('\n')
}

// Empty for a file that is not there
function textOf(file: string): string {
  return (
    unlessGone(() => {
      return fs.readFileSync(file, 'utf8')
    }) ?? ''
  )
}

/** The commit a ref of the main checkout is at, in its own file or among the packed; empty when there is none. */
export function shaOfRef(mainCheckout: string, ref: string): string {
  const git = path.join(mainCheckout, GIT_DIRECTORY)
  const own = textOf(path.join(git, ref)).trim()
  if (own) {
    return own
  }
  const packed = textOf(path.join(git, 'packed-refs'))
    .split(/\r?\n/)
    .find((line) => {
      return line.endsWith(` ${ref}`)
    })
  return packed?.split(' ')[0] ?? ''
}

/**
 * What the reads of a worktree depend on besides its files: its head and where that is, dev and the origin's dev, its
 * index, and what the repository excludes.
 */
export function worktreeStamp(mainCheckout: string, worktree: string): string {
  const linked = LINKED_DIRECTORY_PATTERN.exec(textOf(path.join(worktree, GIT_DIRECTORY)))?.[1]
  const own = linked ? path.resolve(worktree, linked) : path.join(worktree, GIT_DIRECTORY)
  const head = textOf(path.join(own, 'HEAD')).trim()
  const branch = SYMBOLIC_REF_PATTERN.exec(head)?.[1]
  return [
    head,
    ...[branch, DEV_REF, ORIGIN_DEV_REF].map((ref) => {
      return ref ? shaOfRef(mainCheckout, ref) : ''
    }),
    fingerprint(own, ['index']),
    textOf(path.join(mainCheckout, GIT_DIRECTORY, 'info', 'exclude')),
  ].join('\n')
}
