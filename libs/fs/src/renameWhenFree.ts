import fs from 'node:fs'
import { WINDOWS_HELD_CODES } from './internal/WINDOWS_HELD_CODES'
import { hasErrorCode } from './internal/hasErrorCode'
import { setTimeout } from 'node:timers/promises'
import { toError } from '@bemoje/fn/toError'

const LONGEST_PAUSE_MS = 100

/**
 * Renames a file to a path that has none, waiting while another process holds it, as an antivirus can a file just
 * written. Only Windows refuses to rename a held file: elsewhere no failure is waited for.
 *
 * @remarks The rename of node does not wait: it gives up at once on a held file.
 *
 * @throws If it still cannot be renamed after `timeoutMs`, if there is something at `to` after a wait, or for a reason
 * that no wait mends (rejects with the error of node).
 */
export async function renameWhenFree(
  from: string,
  to: string,
  { timeoutMs = 60_000 }: { timeoutMs?: number } = {}
): Promise<void> {
  const heldCodes = process.platform === 'win32' ? WINDOWS_HELD_CODES : []
  const giveUpAt = Date.now() + timeoutMs
  for (let pauseMs = 0; ; pauseMs = Math.min(pauseMs + 10, LONGEST_PAUSE_MS)) {
    try {
      return await fs.promises.rename(from, to)
    } catch (error) {
      if (!hasErrorCode(error, heldCodes) || Date.now() >= giveUpAt) {
        throw toError(error)
      }
      await setTimeout(pauseMs)
      if (fs.existsSync(to)) {
        throw toError(error)
      }
    }
  }
}
