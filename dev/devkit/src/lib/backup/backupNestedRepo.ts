import type { NestedRepo } from './NestedRepo'
import fs from 'fs-extra'
import { getRepoRootDirpath } from '../../repo/workspaces/getRepoRootDirpath'
import { resolveWritable } from '../../repo/files/resolveWritable'
import { runGit } from '../test/runGit'
import upath from 'upath'

// git fails in place of asking for a password, its credential manager too
const NEVER_ASK = { GIT_TERMINAL_PROMPT: '0', GCM_INTERACTIVE: 'never' } as const

/**
 * Commits everything in a nested repo and pushes it. Does nothing where that repo is not, as in a worktree.
 *
 * @returns Whether there was something to commit.
 * @throws When it is behind a link that leads out of the repo, and when preparing it or a git command fails.
 */
export async function backupNestedRepo({ directory, message, prepare }: NestedRepo): Promise<boolean> {
  const root = getRepoRootDirpath()
  const cwd = upath.join(root, directory)
  if (!fs.existsSync(upath.join(cwd, '.git'))) {
    return false
  }
  resolveWritable(root, upath.join(directory, '.git'))
  await prepare?.()
  // Named, so that git never acts on mono: not by looking upwards, nor by the
  // git directory that a hook of mono sets in the environment
  const git = (...args: string[]) => {
    return runGit(['--git-dir=.git', '--work-tree=.', ...args], { cwd, env: NEVER_ASK })
  }
  await git('add', '--all')
  const staged = await git('diff', '--cached', '--name-only')
  if (staged.length) {
    await git('commit', `--message=${message}`)
  }
  await git('push')
  return staged.length > 0
}
