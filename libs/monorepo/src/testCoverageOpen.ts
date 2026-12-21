import type { runPwshCommand } from '@bemoje/run/runPwshCommand'
import { openFileWin32 } from './internal/openFileWin32'

/** Opens the coverage report of the last run with coverage (`openFileWin32`). */
export async function testCoverageOpen(options: Parameters<typeof runPwshCommand>[2] = {}) {
  return await openFileWin32('.dist/coverage/index.html', {
    ...options, //
  })
}
