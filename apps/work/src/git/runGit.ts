import { runProgramSync } from '@bemoje/run/runProgramSync'

/** Runs git with `args` in the folder `cwd` and gives what it printed. Throws when git fails. */
export type RunGit = (args: readonly string[], cwd: string) => string

/** Runs git in a child process and waits for it. */
export const runGit: RunGit = (args, cwd) => {
  return String(runProgramSync('git', args, { cwd, stripFinalNewline: false }).stdout)
}
