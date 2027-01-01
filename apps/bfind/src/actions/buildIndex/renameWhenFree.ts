import fs from 'node:fs'
import { isWindows } from '@bemoje/os/isWindows'
import { setTimeout } from 'node:timers/promises'
import { toError } from '@bemoje/fn/toError'

// What Windows says of a file that another program holds
const HELD_CODES = new Set(['EACCES', 'EPERM', 'EBUSY'])
const GIVE_UP_AFTER_MS = 60_000
const LONGEST_WAIT_MS = 100

/**
 * Renames a file to a path that has none. On Windows another program, as an antivirus, can hold one just written for a
 * moment: it is tried again for up to a minute.
 */
export async function renameWhenFree(from: string, to: string): Promise<void> {
  const start = Date.now()
  for (let waitMs = 0; ; waitMs = Math.min(waitMs + 10, LONGEST_WAIT_MS)) {
    try {
      return await fs.promises.rename(from, to)
    } catch (error) {
      const { code = '' } = error as NodeJS.ErrnoException
      const isHeld = isWindows() && HELD_CODES.has(code)
      if (!isHeld || Date.now() - start >= GIVE_UP_AFTER_MS) {
        throw toError(error)
      }
      await setTimeout(waitMs)
      if (fs.existsSync(to)) {
        throw toError(error)
      }
    }
  }
}
