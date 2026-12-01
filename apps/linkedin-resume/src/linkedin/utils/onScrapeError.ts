import type { CliOptions } from '../../types/CliOptions'
import type { Logger } from '@bemoje/node'
import type { ResumeSection } from '../../types/ResumeSection'
import { prettyStackTrace } from '@bemoje/stacktrace'
import { toError } from '@bemoje/node'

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
