import { getRepoRootDirpath } from '../../repo/workspaces/getRepoRootDirpath'
import { runGit } from './runGit'
import { runProgram } from '@bemoje/run/runProgram'

const NO_SUCH_BRANCH = 1

/** The commit that HEAD and its upstream branch have in common, or `undefined` when the branch has no upstream. */
export async function findMergeBaseWithUpstream(): Promise<string | undefined> {
  const cwd = getRepoRootDirpath()
  // With --quiet, git exits with 1 and writes nothing when there is no such branch; another failure shows in the next call
  const { exitCode } = await runProgram('git', ['rev-parse', '--verify', '--quiet', '@{upstream}'], {
    cwd,
    reject: false,
  })
  if (exitCode === NO_SUCH_BRANCH) {
    return undefined
  }
  const [base] = await runGit(['merge-base', 'HEAD', '@{upstream}'], { cwd })
  return base
}
