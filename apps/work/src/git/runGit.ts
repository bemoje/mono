import path from 'node:path'
import { runProgramSync } from '@bemoje/run/runProgramSync'

/** Runs git with `args` in the folder `cwd` and gives what it printed. Throws when git fails. */
export type RunGit = (args: readonly string[], cwd: string) => string

/** Runs git in a child process and waits for it. */
export const runGit: RunGit = (args, cwd) => {
  return String(runProgramSync('git', args, { cwd, stripFinalNewline: false }).stdout)
}

/**
 * The main checkout of the repository that `cwd` is in: itself, or the checkout a worktree belongs to. The events and
 * the status file are there, whichever worktree a command or a hook runs in.
 */
export function findMainCheckout(cwd: string, run: RunGit = runGit): string {
  return path.dirname(run(['rev-parse', '--path-format=absolute', '--git-common-dir'], cwd).trim())
}
