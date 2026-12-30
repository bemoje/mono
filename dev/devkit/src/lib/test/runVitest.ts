import { ExecaError } from '@bemoje/run/ExecaError'
import { checkTestsRan } from './checkTestsRan'
import colors from 'ansi-colors'
import fs from 'fs-extra'
import repo from '../../../../../repo.config.ts'
import { resolveRemovable } from '../../repo/files/resolveRemovable'
import { runNpmBin } from '@bemoje/run/runNpmBin'
import { toError } from '@bemoje/fn/toError'

/**
 * Runs vitest on the files that were to run. Held, its stdout and stderr are kept in the order it wrote them and printed
 * only when it fails, and the failure is passed on, to end the process as a failed tool does; not held, it prints as it
 * goes. When it passes, its own report must list each test file that was to run. It is given color when devkit prints
 * color, as it has none in a pipe.
 */
export async function runVitest(
  args: string[],
  /** Left out: no check, as for a person who runs the tests to see them. */
  run?: {
    /** The test files that were to run, undefined for every test of the repo. */
    tests: readonly string[] | undefined
    isHeld: boolean
  }
): Promise<void> {
  if (!run) {
    await runNpmBin('vitest', args, { stdio: 'inherit' })
    return
  }
  const reportFile = `${repo.paths.caches.vitest}/report-${process.pid}.json`
  const removable = resolveRemovable(process.cwd(), reportFile)
  const reportArgs = [...args, '--reporter=json', `--outputFile.json=${reportFile}`]
  try {
    if (run.isHeld) {
      await runNpmBin('vitest', reportArgs, { all: true, env: colors.enabled ? { FORCE_COLOR: '1' } : {} })
    } else {
      await runNpmBin('vitest', reportArgs, { stdio: ['ignore', 'inherit', 'inherit'] })
    }
    await checkTestsRan(reportFile, run.tests)
  } catch (error) {
    if (error instanceof ExecaError && error.all) {
      process.stdout.write(`${error.all}\n`)
    }
    throw toError(error)
  } finally {
    await fs.remove(removable)
  }
}
