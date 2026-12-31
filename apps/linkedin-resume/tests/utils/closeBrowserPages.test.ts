import type { Browser } from 'puppeteer'
import { closeBrowserPages } from '../../src/utils/closeBrowserPages'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { vi } from 'vitest'

const pageThatFailsToClose = (isClosed: boolean) => {
  return {
    close: vi.fn(async () => {
      throw new Error('cannot close')
    }),
    isClosed: () => {
      return isClosed
    },
  }
}
const browserOf = (connected: boolean, pages: object[]) => {
  return {
    connected,
    pages: async () => {
      return pages
    },
  } as unknown as Browser
}

describe(closeBrowserPages.name, () => {
  it('should close every page, also after one that closed meanwhile', async () => {
    const pages = [pageThatFailsToClose(true), pageThatFailsToClose(true)]
    await closeBrowserPages(browserOf(true, pages))
    expect(pages[1]!.close).toHaveBeenCalledOnce()
  })

  it('should pass the pages of a browser that is gone', async () => {
    await expect(closeBrowserPages(browserOf(false, [pageThatFailsToClose(false)]))).resolves.toBeUndefined()
  })

  it('should reject when a page that is open cannot be closed', async () => {
    await expect(closeBrowserPages(browserOf(true, [pageThatFailsToClose(false)]))).rejects.toThrow('cannot close')
  })
})
