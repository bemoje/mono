import type { CliOptions } from '../../types/CliOptions'
import type { Logger } from '@bemoje/node/Logger'
import type { ResumeSection } from '../../types/ResumeSection'
import { SectionNotFoundError } from './SectionNotFoundError'
import { prettyStackTrace } from '@bemoje/stacktrace/prettyStackTrace'
import { toError } from '@bemoje/fn/toError'

export function onScrapeError(
  e: unknown,
  section: ResumeSection,
  options: CliOptions,
  logger: Logger
): SectionNotFoundError {
  if (e instanceof SectionNotFoundError) {
    logger.warn(`No ${section} section was found on the page: what an earlier scrape read is kept.`)
    return e
  }
  const error = toError(e)
  error.message = `Error scraping ${section}: ${error.message}`
  error.stack = prettyStackTrace(error)
  logger.error(error)
  throw error
}
