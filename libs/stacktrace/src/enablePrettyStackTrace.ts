import { initColorSettings } from '@mono/node/initColorSettings'
import { prettyStackTrace } from './prettyStackTrace'

/**
 * Enables pretty stack trace formatting for uncaught exceptions.
 */
export function enablePrettyStackTrace() {
  initColorSettings()
  process.prependOnceListener('uncaughtException', (e) => {
    console.error(prettyStackTrace(e))
  })
}
