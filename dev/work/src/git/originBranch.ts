import type { RunGit } from './runGit'
import { branchRef } from './branches'

/** Asks the origin for the newest of its branches. */
export function fetchOrigin(checkout: string, run: RunGit): void {
  run(['fetch', 'origin'], checkout)
}

/** The sha at the tip of the branch of a work on the origin, asked of the origin itself; none when it has none. */
export function originTipOf(checkout: string, handle: string, run: RunGit): string | undefined {
  const [listed = ''] = run(['ls-remote', '--heads', 'origin', branchRef(handle)], checkout).split(/\s+/)
  return listed || undefined
}

/** Deletes the branch of a work on the origin, with whatever it holds. */
export function deleteOriginBranch(checkout: string, handle: string, run: RunGit): void {
  run(['push', 'origin', '--delete', branchRef(handle)], checkout)
}
