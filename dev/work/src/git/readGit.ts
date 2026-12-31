import type { RunGit } from './runGit'
import { runProgram } from '@bemoje/run/runProgram'

/** Runs git with `args` in the directory `cwd` and resolves to what it printed. Rejects when git fails. */
export type ReadGit = (args: readonly string[], cwd: string) => Promise<string>

/**
 * Runs git in a child process, while this one does other things. Git is run alone: a read starts nothing that would have
 * to end with it, and tracking what it starts costs a helper process.
 */
export const readGit: ReadGit = async (args, cwd) => {
  const { stdout } = await runProgram('git', args, { cwd, stripFinalNewline: false, killDescendants: false })
  return String(stdout)
}

/** A git that is waited for, asked as one that is not. */
export function readGitBy(run: RunGit): ReadGit {
  return async (args, cwd) => {
    return run(args, cwd)
  }
}
