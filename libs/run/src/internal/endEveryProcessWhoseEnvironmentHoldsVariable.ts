import fs from 'node:fs'
import path from 'node:path'

/**
 * Sends SIGKILL to every process but this one whose environment, as `/proc` gives it, holds a variable of this name.
 * Synchronous, so that it is done also as this process exits. A process whose environment cannot be read (another
 * user's, gone) is passed.
 *
 * @param procFolder - Only for a test: the folder of `/proc`.
 */
export default function endEveryProcessWhoseEnvironmentHoldsVariable(name: string, procFolder = '/proc'): void {
  for (const entry of fs.readdirSync(procFolder)) {
    if (!/^\d+$/.test(entry) || Number(entry) === process.pid) {
      continue
    }
    try {
      const environment = fs.readFileSync(path.join(procFolder, entry, 'environ'), 'latin1')
      if (`\0${environment}`.includes(`\0${name}=`)) {
        process.kill(Number(entry), 'SIGKILL')
      }
    } catch {}
  }
}
