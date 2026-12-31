import { initColorSettings } from '@bemoje/node/initColorSettings'
import { prettyStackTrace } from './prettyStackTrace'

/**
 * Enables pretty stack trace formatting for uncaught exceptions. The process ends with exit code 1 once the stack
 * trace is written, as node ends it: with a listener of `'uncaughtException'`, node itself goes on and ends with
 * 0.
 */
export function enablePrettyStackTrace(): void {
  initColorSettings()
  process.prependOnceListener('uncaughtException', (e) => {
    console.error(prettyStackTrace(e))
    process.exitCode = 1
    // After what stderr still holds is written: an exit at once can cut it off
    // where stderr is not synchronous
    process.stderr.write('', () => {
      return process.exit(1)
    })
  })
}
