import type { Browser } from 'puppeteer'
import { CHROME_PROFILE_PATH } from './constants'
import type { CliOptions } from './types/CliOptions'
import type { Logger } from '@bemoje/node/Logger'
import { closeBrowserPages } from './utils/closeBrowserPages'
import puppeteer from 'puppeteer'
import { toError } from '@bemoje/fn/toError'

/**
 * Ensures the user is logged in to LinkedIn by first checking login status with a browser as the scrape opens it,
 * headless unless told otherwise, and only opening a window to log in if the user needs to.
 */
export async function userLogin(options: CliOptions, logger: Logger): Promise<void> {
  if (await hasLinkedInSession(options)) {
    logger.info('Already logged in to LinkedIn.')
    return
  }

  logger.info('You are not logged in to LinkedIn.')
  logger.info('Please log in using the browser window that will open.')
  logger.info('The process will continue once you are logged in...')

  const browser: Browser = await puppeteer.launch({
    headless: false,
    userDataDir: CHROME_PROFILE_PATH,
    args: ['--start-maximized'],
    defaultViewport: null,
  })

  try {
    const page = await browser.newPage()
    await page.goto('https://www.linkedin.com/feed/?locale=en_US', {
      waitUntil: 'domcontentloaded',
      timeout: 20_000,
    })

    await page.waitForFunction(
      () => {
        return globalThis.location.href.includes('/feed')
      },
      { timeout: 0 }
    )

    logger.info('LinkedIn login detected. You are now logged in.')
  } catch (error) {
    logger.error('Failed to log in to LinkedIn.')
    throw toError(error)
  } finally {
    await closeBrowserPages(browser)
    await browser.close()
  }
}

async function hasLinkedInSession({ headless }: CliOptions): Promise<boolean> {
  const browser: Browser = await puppeteer.launch({
    headless: headless ? 'shell' : false,
    userDataDir: CHROME_PROFILE_PATH,
  })

  try {
    const page = await browser.newPage()
    await page.goto('https://www.linkedin.com/feed/?locale=en_US', {
      waitUntil: 'domcontentloaded',
      timeout: 20_000,
    })
    const url = page.url()
    return !url.includes('/login') && !url.includes('/authwall')
  } finally {
    await closeBrowserPages(browser)
    await browser.close()
  }
}
