import type { Page } from 'puppeteer'
import { SectionNotFoundError } from './SectionNotFoundError'
import { TimeoutError } from 'puppeteer'
import { toError } from '@bemoje/fn/toError'

/** Waits for the list of a details page. */
export async function waitForSection(page: Page): Promise<void> {
  try {
    await page.waitForSelector('.scaffold-finite-scroll__content', { timeout: 15_000 })
  } catch (error) {
    if (error instanceof TimeoutError) {
      throw new SectionNotFoundError()
    }
    throw toError(error)
  }
}
