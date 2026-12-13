import type { RunGit } from './runGit'
import path from 'node:path'
import { runGit } from './runGit'

/**
 * The main checkout of the repository that `cwd` is in: itself, or the checkout a worktree belongs to. The events and
 * the status file are there, whichever worktree a command or a hook runs in.
 */
export function findMainCheckout(cwd: string, run: RunGit = runGit): string {
  return path.dirname(run(['rev-parse', '--path-format=absolute', '--git-common-dir'], cwd).trim())
}
