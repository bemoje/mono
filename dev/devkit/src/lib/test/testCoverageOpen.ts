import type { RunResult } from '@bemoje/run/RunResult'
import type { runPwshCommand } from '@bemoje/run/runPwshCommand'
import { openFileWin32 } from '../openFileWin32'
import repo from '../../../../../repo.config.ts'

/** Opens the coverage report of the last run with coverage. */
export async function testCoverageOpen(options: Parameters<typeof runPwshCommand>[2] = {}): Promise<RunResult> {
  return await openFileWin32(`${repo.root.coverage}/index.html`, {
    ...options, //
  })
}
