import type { RunGit } from './runGit'
import { exitCodeOfFailure } from './runFailure'
import { toError } from '@bemoje/fn/toError'

// Whole names: dev alone is also a directory of the repo, and git refuses to
// guess which is meant
/** The local dev. */
export const DEV_REF = 'refs/heads/dev'
/** The dev of the origin, as last fetched. */
export const ORIGIN_DEV_REF = 'refs/remotes/origin/dev'

/** The branch of a work. */
export function branchRef(handle: string): string {
  return `refs/heads/${handle}`
}

/** Whether a work has a local branch. */
export function hasBranch(checkout: string, handle: string, run: RunGit): boolean {
  const ref = branchRef(handle)
  return run(['for-each-ref', '--format=%(refname)', ref], checkout).trim() === ref
}

/** Whether the one commit is in the other, or is the same. */
export function isAncestor(
  commits: { readonly ancestor: string; readonly of: string },
  checkout: string,
  run: RunGit
): boolean {
  try {
    run(['merge-base', '--is-ancestor', commits.ancestor, commits.of], checkout)
    return true
  } catch (error) {
    // Any other code is a failure to say
    if (exitCodeOfFailure(error) === 1) {
      return false
    }
    throw toError(error)
  }
}

/** The commits of one ref that another lacks, newest first, each as its short sha and its subject. */
export function commitsLackedBy(
  refs: { readonly of: string; readonly lackedBy: string },
  checkout: string,
  run: RunGit
): string[] {
  const listed = run(['log', '--no-color', '--format=%h %s', `${refs.lackedBy}..${refs.of}`, '--'], checkout)
  return listed.split(/\r?\n/).filter(Boolean)
}

/** Whether a merge commit is among the commits of one ref that another lacks. */
export function isMergeLackedBy(
  refs: { readonly of: string; readonly lackedBy: string },
  checkout: string,
  run: RunGit
): boolean {
  const args = ['rev-list', '--merges', '--max-count=1', `${refs.lackedBy}..${refs.of}`, '--']
  return run(args, checkout).trim() !== ''
}

/** The sha of the commit a ref names. */
export function commitOf(ref: string, checkout: string, run: RunGit): string {
  return run(['rev-parse', '--verify', `${ref}^{commit}`], checkout).trim()
}

/** The sha of the tree of the commit a ref names. */
export function treeOf(ref: string, checkout: string, run: RunGit): string {
  return run(['rev-parse', '--verify', `${ref}^{tree}`], checkout).trim()
}

/** The branch a checkout is on; empty when it is on none. */
export function currentBranchOf(checkout: string, run: RunGit): string {
  return run(['branch', '--show-current'], checkout).trim()
}
