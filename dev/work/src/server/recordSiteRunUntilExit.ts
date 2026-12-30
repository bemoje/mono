import { deleteSiteRun } from '../database/siteRunsTable'
import os from 'node:os'
import { saveSiteRun } from '../database/siteRunsTable'

// Ctrl+C, a kill and a closed terminal: none of them runs the listeners of the
// process's exit by itself
const STOP_SIGNALS = ['SIGINT', 'SIGTERM', 'SIGHUP'] as const
const SIGNAL_EXIT_CODE_BASE = 128

/** Records that this process serves the site on `port`, until it ends or the returned function is called. */
export function recordSiteRunUntilExit(mainCheckout: string, port: number): () => void {
  const run = { port, pid: process.pid }
  const forget = () => {
    deleteSiteRun(mainCheckout, run)
  }
  saveSiteRun(mainCheckout, run)
  process.once('exit', forget)
  for (const signal of STOP_SIGNALS) {
    process.once(signal, () => {
      process.exit(SIGNAL_EXIT_CODE_BASE + os.constants.signals[signal])
    })
  }
  return forget
}
