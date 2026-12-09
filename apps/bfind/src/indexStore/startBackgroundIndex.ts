import { APPDATA_DIRPATH } from '../constants'
import type { ChildProcess } from 'node:child_process'
import { INDEX_LOG_FILEPATH } from '../constants'
import fs from 'fs-extra'
import { runSelf } from '@bemoje/run/runSelf'

/**
 * Starts `bfind index` as a process of its own, which goes on when this one ends. What it prints goes to the log
 * file.
 */
export function startBackgroundIndex(): ChildProcess {
  fs.ensureDirSync(APPDATA_DIRPATH)
  // By its descriptor, which the child gets as it is: as `{ file }` execa writes it, so this process waits for the
  // child. execa takes any descriptor, but its types only 1 to 9.
  const log = fs.openSync(INDEX_LOG_FILEPATH, 'w') as 3
  try {
    // Not ended by this process, which does not wait for it: a build that fails says so in the log
    const child = runSelf(['index'], {
      detached: true,
      stdout: log,
      stderr: log,
      killDescendants: false,
      reject: false,
    })
    child.nodeChildProcess.unref()
    return child.nodeChildProcess
  } finally {
    fs.closeSync(log)
  }
}
