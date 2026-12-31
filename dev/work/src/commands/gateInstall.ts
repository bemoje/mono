import { exitCodeOfRun } from '@bemoje/devkit/src/repo/run/exitCodeOfRun'
import { runYarn } from '@bemoje/run/runYarn'
import { takeGateReport } from '@bemoje/devkit/src/lib/steps/takeGateReport'

/** Runs `yarn install` with these flags, its output this process's, and gives its exit code. */
export type Install = (flags: readonly string[]) => Promise<number>

/**
 * The install step of a gate, marked and timed as every step of it. It is no step of `dk run`, which cannot start where
 * it lacks a package that a merge added. Sets the exit code of this process to yarn's.
 */
export async function runInstallStep(flags: readonly string[], install: Install = yarnInstall): Promise<void> {
  const run = async () => {
    process.exitCode = await install(flags)
  }
  const report = takeGateReport()
  await (report ? report.step(['install', ...flags].join(' '), run) : run())
}

async function yarnInstall(flags: readonly string[]): Promise<number> {
  const stdio = ['ignore', 'inherit', 'inherit'] as const
  return exitCodeOfRun(await runYarn(['install', ...flags], { stdio, reject: false }))
}
