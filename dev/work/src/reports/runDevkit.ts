import { DEVKIT_ENTRY } from '@bemoje/devkit/src/repo/config/DEVKIT_ENTRY'
import { runFile } from '@bemoje/run/runFile'
import { stripVTControlCharacters } from 'node:util'

const GIVEN_UP_AFTER_MS = 600_000

/** What a run of devkit said. */
export type DevkitRun = { readonly isFailed: boolean; readonly stdout: string; readonly stderr: string }

/** Runs devkit with `args` as a process of its own, each argument as it is: there is no shell between. */
export type RunDevkit = (args: readonly string[]) => Promise<DevkitRun>

/** Runs the devkit of `checkout` there. */
export function devkitIn(checkout: string): RunDevkit {
  return async (args) => {
    const run = await runFile(DEVKIT_ENTRY, args, { cwd: checkout, reject: false, timeout: GIVEN_UP_AFTER_MS })
    const said = stripVTControlCharacters(String(run.stderr ?? '')).trim()
    // A process that did not start, or was ended, has said nothing itself
    const stderr = said || (run.failed ? String(run.shortMessage) : '')
    return { isFailed: run.failed, stdout: String(run.stdout ?? ''), stderr }
  }
}
