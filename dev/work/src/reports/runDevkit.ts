import { DEVKIT_ENTRY } from '@bemoje/devkit/src/repo/config/DEVKIT_ENTRY'
import { minutesToMs } from '@bemoje/date/minutesToMs'
import { runFile } from '@bemoje/run/runFile'
import { stripVTControlCharacters } from 'node:util'
import { withoutMachinePaths } from '@bemoje/devkit/src/repo/files/withoutMachinePaths'

const GIVEN_UP_AFTER_MS = minutesToMs(10)

/** What a run of devkit said. */
export type DevkitRun = { readonly isFailed: boolean; readonly stdout: string; readonly stderr: string }

/** Runs devkit with `args` as a process of its own, each argument as it is: there is no shell between. */
export type RunDevkit = (
  args: readonly string[],
  how?: {
    /** Ends the run when it aborts. */
    readonly stop?: AbortSignal
    readonly giveUpAfterMs?: number
  }
) => Promise<DevkitRun>

/** Runs the devkit of `checkout` there. */
export function devkitIn(checkout: string): RunDevkit {
  return async (args, { stop, giveUpAfterMs = GIVEN_UP_AFTER_MS } = {}) => {
    const run = await runFile(DEVKIT_ENTRY, args, {
      cwd: checkout,
      reject: false,
      timeout: giveUpAfterMs,
      ...(stop ? { cancelSignal: stop } : {}),
    })
    const said = withoutMachinePaths(stripVTControlCharacters(String(run.stderr ?? '')).trim(), checkout)
    // A process that did not start, or was ended, has said nothing itself
    const stderr = run.failed && !said ? 'devkit failed, and said nothing' : said
    const isGivenUp = run.failed && run.timedOut
    return {
      isFailed: run.failed,
      stdout: String(run.stdout ?? ''),
      stderr: isGivenUp ? 'devkit took too long, and was ended' : stderr,
    }
  }
}
