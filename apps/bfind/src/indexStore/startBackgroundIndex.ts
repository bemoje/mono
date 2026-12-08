import { APPDATA_DIRPATH } from '../constants'
import type { ChildProcess } from 'node:child_process'
import { INDEX_LOG_FILEPATH } from '../constants'
import fs from 'fs-extra'
import { spawn } from 'node:child_process'

/**
 * Starts `bfind index` as a process of its own, which goes on when this one ends. What it prints goes to the log
 * file.
 */
export function startBackgroundIndex(): ChildProcess {
  fs.ensureDirSync(APPDATA_DIRPATH)
  const log = fs.openSync(INDEX_LOG_FILEPATH, 'w')
  try {
    // As this process was started: the same node, flags and script
    const child = spawn(process.execPath, [...process.execArgv, process.argv[1], 'index'], {
      detached: true,
      stdio: ['ignore', log, log],
      windowsHide: true,
    })
    child.unref()
    return child
  } finally {
    fs.closeSync(log)
  }
}
