import { runYarn as startYarn } from '@bemoje/run/runYarn'

/** How a yarn command ended, and all it printed. */
export type YarnEnd = { readonly exitCode: number; readonly output: string }

/** Runs yarn with `args` in the checkout `cwd`. Does not throw when yarn fails. */
export type RunYarn = (args: readonly string[], cwd: string) => Promise<YarnEnd>

/** Runs yarn in a child process. */
export const runYarn: RunYarn = async (args, cwd) => {
  const end = await startYarn(args, { cwd, all: true, reject: false })
  // One that did not start or was stopped has no code, and its message says so
  return end.exitCode === undefined
    ? { exitCode: 1, output: end.message ?? '' }
    : { exitCode: end.exitCode, output: String(end.all) }
}
