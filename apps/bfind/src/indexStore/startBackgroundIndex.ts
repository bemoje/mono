import { APPDATA_DIRPATH } from '../constants'
import type { ChildProcess } from 'node:child_process'
import { INDEX_LOG_FILEPATH } from '../constants'
import { ensureDirectory } from '../util/ensureDirectory'
import { runSelf } from '@bemoje/run/runSelf'

/**
 * Starts `bfind index` with the options of the words as a process of its own, which goes on when this one ends. What
 * it prints goes to the log file: a build that fails says so there.
 */
export function startBackgroundIndex(words: readonly string[] = []): ChildProcess {
  ensureDirectory(APPDATA_DIRPATH)
  const log = { file: INDEX_LOG_FILEPATH }
  return runSelf(['index', '--json', ...words], { background: true, stdout: log, stderr: log }).nodeChildProcess
}
