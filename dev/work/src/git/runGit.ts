import { isObject } from '@bemoje/is/isObject'
import { runProgramSync } from '@bemoje/run/runProgramSync'
import { secondsToMs } from '@bemoje/date/secondsToMs'
import { toError } from '@bemoje/fn/toError'

/** Runs git with `args` in the directory `cwd`, `env` added to the environment, and gives what it printed. Throws when git fails. */
export type RunGit = (args: readonly string[], cwd: string, env?: Readonly<Record<string, string>>) => string

/** Runs git in a child process and waits for it. */
export const runGit: RunGit = (args, cwd, env = {}) => {
  return printedBy(args, { cwd, env })
}

/**
 * The same, for a process that is not to hang with git: one that takes longer is ended, and the error is none of git's,
 * so that it is not taken for an answer. Git may have ended with an exit code, and only its pipe be held by another.
 */
export function runGitWithin(limitMs: number): RunGit {
  return (args, cwd, env = {}) => {
    try {
      return printedBy(args, { cwd, env, timeout: limitMs })
    } catch (error) {
      if (isObject(error) && error.timedOut === true) {
        throw new Error(
          `git ${args.join(' ')} did not end in ${limitMs / secondsToMs(1)} s, or another process holds its output: it was given up`,
          { cause: error }
        )
      }
      throw toError(error)
    }
  }
}

function printedBy(
  args: readonly string[],
  how: { readonly cwd: string; readonly env: Readonly<Record<string, string>>; readonly timeout?: number }
): string {
  return String(runProgramSync('git', args, { ...how, stripFinalNewline: false }).stdout)
}
