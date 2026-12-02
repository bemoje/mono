import type { CliOptions } from '../../types/CliOptions'
import type { Logger } from '@bemoje/node/createLogger'
import type { ResumeSection } from '../../types/ResumeSection'
import { prettyStackTrace } from '@bemoje/stacktrace/prettyStackTrace'
import { toError } from '@bemoje/node/toError'

export function onScrapeError(e: unknown, section: ResumeSection, options: CliOptions, logger: Logger) {
  if (e === 'ignore') {
    return e
  }
  const error = toError(e)
  error.message = `Error scraping ${section}: ${error.message}`
  error.stack = prettyStackTrace(error)
  logger.error(error)
  throw error
}
