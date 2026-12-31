import type { Browser } from 'puppeteer'
import { CHROME_PROFILE_PATH } from './constants'
import type { CliOptions } from './types/CliOptions'
import type { Logger } from '@bemoje/node/Logger'
import { closeBrowserPages } from './utils/closeBrowserPages'
import { entriesOf } from '@bemoje/iter/entriesOf'
import puppeteer from 'puppeteer'
import { scrapeEducation } from './linkedin/scrapeEducation'
import { scrapeExperience } from './linkedin/scrapeExperience'
import { scrapeProfile } from './linkedin/scrapeProfile'
import { scrapeProjects } from './linkedin/scrapeProjects'
import { scrapeRecommendations } from './linkedin/scrapeRecommendations'
import { scrapeSkills } from './linkedin/scrapeSkills'

export async function scrapeLinkedIn(options: CliOptions, logger: Logger): Promise<void> {
  const browser = await puppeteer.launch({
    headless: options.headless ? 'shell' : false,
    userDataDir: CHROME_PROFILE_PATH,
    args: ['--start-maximized'],
    defaultViewport: null,
  })

  try {
    await runScrapers(browser, options, logger)
  } finally {
    if (!options.keepOpen) {
      await closeBrowserPages(browser)
      await browser.close()
    }
  }
}

const SCRAPERS = {
  profile: scrapeProfile,
  skills: scrapeSkills,
  recommendations: scrapeRecommendations,
  projects: scrapeProjects,
  experience: scrapeExperience,
  education: scrapeEducation,
} as const

// Runs each to its end, so that one that fails does not close the browser on
// the others
async function runScrapers(browser: Browser, options: CliOptions, logger: Logger): Promise<void> {
  const scrapers = entriesOf(SCRAPERS)
  const results = await Promise.allSettled(
    scrapers.map(([, scrape]) => {
      return scrape(browser, options, logger)
    })
  )
  const failed = scrapers.filter((_, index) => {
    return results[index].status === 'rejected'
  })
  if (!failed.length) {
    return
  }
  const parts = failed.map(([part]) => {
    return part
  })
  const reasons = results.flatMap((result) => {
    return result.status === 'rejected' ? [result.reason] : []
  })
  throw new Error(`The scrape failed for: ${parts.join(', ')}. Nothing was rendered; what was scraped is kept.`, {
    cause: new AggregateError(reasons),
  })
}
