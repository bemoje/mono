import type { Browser } from 'puppeteer'

export async function closeBrowserPages(browser: Browser): Promise<void> {
  for (const page of await browser.pages()) {
    await page.close().catch(() => {
      // Whatever keeps a page open, the browser is closed next, which ends it.
      // A throw here would leave the browser running
    })
  }
}
