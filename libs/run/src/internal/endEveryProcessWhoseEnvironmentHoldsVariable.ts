import { isSystemError } from './isSystemError'
import { toError } from '@bemoje/fn/toError'
import fs from 'node:fs'
import path from 'node:path'

/**
 * Sends SIGKILL to every process but this one whose environment, as `/proc` gives it, holds a variable of this name.
 * Synchronous, so that it is done also as this process exits. A process whose environment cannot be read (another
 * user's, gone) is passed.
 */
export function endEveryProcessWhoseEnvironmentHoldsVariable(
  name: string,
  /** Only for a test: the directory read in place of /proc. */
  procDirectory: string = '/proc'
): void {
  for (const entry of fs.readdirSync(procDirectory)) {
    if (!/^\d+$/.test(entry) || Number(entry) === process.pid) {
      continue
    }
    try {
      const environment = fs.readFileSync(path.join(procDirectory, entry, 'environ'), 'latin1')
      if (`\0${environment}`.includes(`\0${name}=`)) {
        process.kill(Number(entry), 'SIGKILL')
      }
    } catch (error) {
      if (!isSystemError(error)) {
        throw toError(error)
      }
    }
  }
}
