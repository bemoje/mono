import { getRepoRootDirpath } from '../../repo/workspaces/getRepoRootDirpath'
import { runGit } from './runGit'
import { runProgram } from '@bemoje/run/runProgram'

const BRANCHES_WITH_NO_PULL_REQUEST: ReadonlySet<string> = new Set(['dev', 'main'])
const PULL_REQUEST_BASE = 'refs/remotes/origin/dev'
const NO_SUCH_REF = 1

/**
 * The commit that the gate before a push tests the changes since: what HEAD has in common with the upstream on the branches
 * dev and main, and with `origin/dev`, which its pull request goes into, on any other branch.
 *
 * @returns `undefined` when there is no such upstream or `origin/dev`.
 */
export async function findBaseCommit(): Promise<string | undefined> {
  const cwd = getRepoRootDirpath()
  const [branch] = await runGit(['branch', '--show-current'], { cwd })
  // No branch, a detached HEAD, compares with origin/dev too
  const ref = branch && BRANCHES_WITH_NO_PULL_REQUEST.has(branch) ? '@{upstream}' : PULL_REQUEST_BASE
  if (!(await hasRef(ref, cwd))) {
    return undefined
  }
  const [base] = await runGit(['merge-base', 'HEAD', ref], { cwd })
  return base
}

async function hasRef(ref: string, cwd: string): Promise<boolean> {
  // With --quiet, git exits with 1 and writes nothing when there is no such
  // ref; another failure shows in the next call
  const { exitCode } = await runProgram('git', ['rev-parse', '--verify', '--quiet', ref], { cwd, reject: false })
  return exitCode !== NO_SUCH_REF
}
