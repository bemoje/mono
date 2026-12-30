import { runYarn as startYarn } from '@bemoje/run/runYarn'

/** How a yarn command ended, and all it printed. */
export type YarnEnd = { readonly exitCode: number; readonly output: string }

/**
 * Runs yarn with `args` in the checkout `cwd`. What it prints also goes to the file `log`, when one is given, as it
 * comes. Does not throw when yarn fails.
 */
export type RunYarn = (args: readonly string[], cwd: string, log?: string) => Promise<YarnEnd>

/** Runs yarn in a child process. */
export const runYarn: RunYarn = async (args, cwd, log) => {
  const printsTo = log === undefined ? ('pipe' as const) : (['pipe', { file: log }] as const)
  const end = await startYarn(args, { cwd, stdout: printsTo, stderr: printsTo, all: true, reject: false })
  // One that did not start or was stopped has no code, and its message says so
  return end.exitCode === undefined
    ? { exitCode: 1, output: end.message ?? '' }
    : { exitCode: end.exitCode, output: String(end.all) }
}
