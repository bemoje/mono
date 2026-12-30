import type { Browser } from 'puppeteer'
import type { CliOptions } from '../../types/CliOptions'
import type { Logger } from '@bemoje/node/Logger'
import type { Page } from 'puppeteer'
import type { ResumeSection } from '../../types/ResumeSection'
import { entriesOf } from '@bemoje/iter/entriesOf'
import { onScrapeError } from './onScrapeError'
import { scrapeOutputJson } from './scrapeOutputJson'

interface ScrapeContext {
  browser: Browser
  options: CliOptions
  logger: Logger
}

/** What a scrape read, by the section whose file it goes in. */
type ScrapedParts = Partial<Record<ResumeSection, object>>

/**
 * Scrapes on a page of its own, and writes what was read only when all of it was: a scrape that fails leaves the files
 * of an earlier one.
 */
export async function scrapeSection(
  section: ResumeSection,
  { browser, options, logger }: ScrapeContext,
  scrape: (page: Page) => Promise<ScrapedParts>
): Promise<void> {
  const page = await browser.newPage()
  try {
    const parts = await scrape(page)
    for (const [part, data] of entriesOf(parts)) {
      // a part that is there has its data
      await scrapeOutputJson(data!, part, logger, options)
    }
  } catch (error) {
    onScrapeError(error, section, options, logger)
  } finally {
    if (!options.keepOpen) {
      await page.close()
    }
  }
}
