import fs from 'node:fs'
import { hasErrorCode } from './internal/hasErrorCode'
import { setTimeout } from 'node:timers/promises'
import { toError } from '@bemoje/fn/toError'

const HELD_CODES = ['EBUSY', 'ENOTEMPTY'] as const
// Windows also says of a held file that the right to it is missing, which
// elsewhere does not pass with time
const HELD_CODES_ON_WINDOWS = [...HELD_CODES, 'EACCES', 'EPERM'] as const
const PAUSE_MS = 100

/**
 * Removes a file, or a directory with all in it, waiting while another process holds something of it. A path that leads
 * nowhere is no error.
 *
 * @remarks The retries of node do not do this on Windows: its synchronous removal gives up at once on a busy file, and
 * its asynchronous one repeats the retries of a file for each retry of each directory above it: minutes for one file.
 *
 * @throws If it still cannot be removed after `timeoutMs`, or for a reason that no wait mends (rejects with the error
 * of node, which names what could not be removed).
 */
export async function removeWhenFree(
  fspath: string,
  { timeoutMs = 60_000 }: { timeoutMs?: number } = {}
): Promise<void> {
  const heldCodes = process.platform === 'win32' ? HELD_CODES_ON_WINDOWS : HELD_CODES
  const giveUpAt = performance.now() + timeoutMs
  for (;;) {
    try {
      return await fs.promises.rm(fspath, { recursive: true, force: true })
    } catch (error) {
      if (!hasErrorCode(error, heldCodes) || performance.now() >= giveUpAt) {
        throw toError(error)
      }
      await setTimeout(PAUSE_MS)
    }
  }
}
