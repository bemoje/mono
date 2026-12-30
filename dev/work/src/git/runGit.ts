import { runProgramSync } from '@bemoje/run/runProgramSync'

/** Runs git with `args` in the directory `cwd`, `env` added to the environment, and gives what it printed. Throws when git fails. */
export type RunGit = (args: readonly string[], cwd: string, env?: Readonly<Record<string, string>>) => string

/** Runs git in a child process and waits for it. */
export const runGit: RunGit = (args, cwd, env = {}) => {
  return String(runProgramSync('git', args, { cwd, env, stripFinalNewline: false }).stdout)
}
