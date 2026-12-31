import { toError } from '@bemoje/fn/toError'
import type { Browser } from 'puppeteer'

export async function closeBrowserPages(browser: Browser): Promise<void> {
  for (const page of await browser.pages()) {
    await page.close().catch((error: unknown) => {
      // One that closed meanwhile, or of a browser that is gone, is closed
      if (browser.connected && !page.isClosed()) {
        throw toError(error)
      }
    })
  }
}
