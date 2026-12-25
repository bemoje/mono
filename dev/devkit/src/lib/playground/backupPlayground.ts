import fs from 'fs-extra'
import { getRepoRootDirpath } from '../../repo/workspaces/getRepoRootDirpath'
import repo from '../../../../../repo.config.ts'
import { runGit } from '../test/runGit'
import upath from 'upath'

/** git fails in place of asking for a password, its credential manager too. */
const NEVER_ASK = { GIT_TERMINAL_PROMPT: '0', GCM_INTERACTIVE: 'never' }

/**
 * Commits everything in the playground's source, a git repo of its own that mono ignores, and pushes it. Does nothing
 * where that repo is not, as in a worktree.
 *
 * @returns Whether there was something to commit.
 * @throws {Error} When a git command fails.
 */
export async function backupPlayground(): Promise<boolean> {
  const cwd = upath.join(getRepoRootDirpath(), repo.kinds.dev, 'playground', repo.workspace.src)
  if (!fs.existsSync(upath.join(cwd, '.git'))) {
    return false
  }
  // Named, so that git never acts on mono: not by looking upwards, nor by the GIT_DIR a hook of mono sets
  const git = (...args: string[]) => {
    return runGit(['--git-dir=.git', '--work-tree=.', ...args], { cwd, env: NEVER_ASK })
  }
  await git('add', '--all')
  const staged = await git('diff', '--cached', '--name-only')
  if (staged.length) {
    await git('commit', '--message=play')
  }
  await git('push')
  return staged.length > 0
}
